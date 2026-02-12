import { Router } from "express";
import multer from "multer";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "../lib/prisma.js";
import { isTranscriptionUnavailable, summarizeAsSoap, transcribeAudio } from "../services/ai.js";

const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB for Whisper
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(mp3|mp4|mpeg|mpga|m4a|wav|webm)$/i;
    if (allowed.test(file.originalname) || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("Only audio files are allowed"));
    }
  },
});

export const notesRouter = Router();

notesRouter.get("/", async (_req, res) => {
  try {
    const notes = await prisma.note.findMany({
      orderBy: { createdAt: "desc" },
      include: { patient: { select: { id: true, name: true, patientId: true } } },
    });
    res.json(notes);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

notesRouter.get("/:id", async (req, res) => {
  try {
    const note = await prisma.note.findUnique({
      where: { id: req.params.id },
      include: { patient: true },
    });
    if (!note) return res.status(404).json({ error: "Note not found" });
    res.json(note);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch note" });
  }
});

notesRouter.post("/", async (req, res) => {
  try {
    const { patientId, text } = req.body as { patientId?: string; text?: string };
    if (!patientId || typeof patientId !== "string") {
      return res.status(400).json({ error: "patientId is required" });
    }

    const rawInput = (text ?? "").trim();
    let transcribedText: string | null = null;
    let summary: string | null = null;

    if (rawInput) {
      const soap = await summarizeAsSoap(rawInput);
      summary = soap || null;
    }

    const note = await prisma.note.create({
      data: {
        patientId,
        rawInput: rawInput || null,
        transcribedText,
        summary,
      },
      include: { patient: true },
    });
    res.status(201).json(note);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create note" });
  }
});

notesRouter.post("/upload", upload.single("audio"), async (req, res) => {
  const file = req.file;
  const patientId = req.body?.patientId as string | undefined;

  if (!patientId) {
    if (file) await fs.unlink(file.path).catch(() => {});
    return res.status(400).json({ error: "patientId is required" });
  }
  if (!file) {
    return res.status(400).json({ error: "audio file is required" });
  }

  const filePath = path.join(process.cwd(), file.path);

  const hasOpenAiKey = Boolean(process.env.OPENAI_API_KEY?.trim());
  if (!hasOpenAiKey) {
    await fs.unlink(filePath).catch(() => {});
    return res.status(503).json({ error: "Transcription unavailable", useBrowserFallback: true });
  }

  try {
    const transcribedText = await transcribeAudio(filePath);

    if (isTranscriptionUnavailable(transcribedText)) {
      await fs.unlink(filePath).catch(() => {});
      return res.status(503).json({
        error: "Transcription unavailable",
        useBrowserFallback: true,
      });
    }

    const summaryRaw = transcribedText ? await summarizeAsSoap(transcribedText) : "";
    const summary = summaryRaw || null;

    const note = await prisma.note.create({
      data: {
        patientId,
        rawInput: null,
        transcribedText: transcribedText || null,
        summary,
      },
      include: { patient: true },
    });

    await fs.unlink(filePath).catch(() => {});
    res.status(201).json(note);
  } catch (e) {
    await fs.unlink(filePath).catch(() => {});
    console.error(e);
    res.status(500).json({
      error: "Failed to save note",
      details: e instanceof Error ? e.message : "Unknown error",
    });
  }
});
