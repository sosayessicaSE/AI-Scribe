import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const patientsRouter = Router();

patientsRouter.get("/", async (_req, res) => {
  try {
    const patients = await prisma.patient.findMany({
      orderBy: { name: "asc" },
    });
    res.json(patients);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch patients" });
  }
});

patientsRouter.get("/:id", async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: req.params.id },
      include: { notes: { orderBy: { createdAt: "desc" }, take: 5 } },
    });
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    res.json(patient);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch patient" });
  }
});
