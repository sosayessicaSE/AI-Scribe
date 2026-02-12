import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getNotes } from "../api";
import type { Note } from "../types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function preview(text: string | null, max = 80) {
  if (!text) return "—";
  return text.length <= max ? text : text.slice(0, max) + "…";
}

export function NoteList() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getNotes()
      .then(setNotes)
      .catch(() => setError("Failed to load notes"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page"><p>Loading notes…</p></div>;
  if (error) return <div className="page"><p className="error">{error}</p></div>;

  return (
    <div className="page note-list-page">
      <h1>Notes</h1>
      {notes.length === 0 ? (
        <p className="empty">No notes yet. <Link to="/new">Create one</Link>.</p>
      ) : (
        <ul className="note-list">
          {notes.map((note) => (
            <li key={note.id} className="note-list-item">
              <Link to={`/notes/${note.id}`} className="note-list-link">
                <div className="note-list-meta">
                  <span className="note-patient">{note.patient?.name ?? "Unknown"}</span>
                  <span className="note-date">{formatDate(note.createdAt)}</span>
                </div>
                <p className="note-preview">
                  {preview(note.summary ?? note.transcribedText ?? note.rawInput)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
