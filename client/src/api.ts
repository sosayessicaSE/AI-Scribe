const BASE = "/api";

export async function getPatients(): Promise<import("./types").Patient[]> {
  const res = await fetch(`${BASE}/patients`);
  if (!res.ok) throw new Error("Failed to fetch patients");
  return res.json();
}

export async function getNotes(): Promise<import("./types").Note[]> {
  const res = await fetch(`${BASE}/notes`);
  if (!res.ok) throw new Error("Failed to fetch notes");
  return res.json();
}

export async function getNote(id: string): Promise<import("./types").Note> {
  const res = await fetch(`${BASE}/notes/${id}`);
  if (!res.ok) throw new Error("Failed to fetch note");
  return res.json();
}

export async function createNoteFromText(
  patientId: string,
  text: string
): Promise<import("./types").Note> {
  const res = await fetch(`${BASE}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ patientId, text }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to create note");
  }
  return res.json();
}

export async function createNoteFromAudio(
  patientId: string,
  file: File
): Promise<import("./types").Note> {
  const form = new FormData();
  form.append("patientId", patientId);
  form.append("audio", file);
  const res = await fetch(`${BASE}/notes/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? data.details ?? "Upload failed");
  }
  return res.json();
}
