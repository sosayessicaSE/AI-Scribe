import fs from "node:fs";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY ?? "",
});

export const AI_UNAVAILABLE_MESSAGE =
  "[AI unavailable — check OpenAI key and quota at platform.openai.com]";

/** Returns true when transcription failed or is invalid; client should use browser fallback. */
export function isTranscriptionUnavailable(text: string): boolean {
  if (text === AI_UNAVAILABLE_MESSAGE) return true;
  if (typeof text !== "string" || !text.trim()) return true;
  return false;
}

export async function transcribeAudio(filePath: string): Promise<string> {
  try {
    const file = fs.createReadStream(filePath);
    const response = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
    });
    const text = response?.text;
    if (typeof text !== "string") return AI_UNAVAILABLE_MESSAGE;
    if (!text.trim()) return AI_UNAVAILABLE_MESSAGE;
    return text;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.warn(
      "Whisper transcription failed (connection or quota). Client will use browser fallback if available:",
      msg
    );
    return AI_UNAVAILABLE_MESSAGE;
  }
}

const SOAP_PROMPT = `You are a clinical scribe. Convert the following note into a concise SOAP note format.
SOAP format:
- Subjective: patient's reported symptoms and history
- Objective: observations, vitals, findings
- Assessment: clinical impression
- Plan: next steps, treatments, follow-up

Keep each section brief. Output only the SOAP note, no preamble.`;

export async function summarizeAsSoap(rawText: string): Promise<string> {
  if (!rawText.trim()) return "";
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SOAP_PROMPT },
        { role: "user", content: rawText },
      ],
      max_tokens: 800,
    });
    return response.choices[0]?.message?.content?.trim() ?? "";
  } catch (e) {
    console.warn("SOAP summary failed:", e instanceof Error ? e.message : e);
    return "";
  }
}
