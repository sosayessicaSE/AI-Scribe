import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { getNote } from "../api";
import type { Note } from "../types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatDob(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

const SERVER_AI_UNAVAILABLE_MSG =
  "[AI unavailable — check OpenAI key and quota at platform.openai.com]";

function isUnavailablePlaceholder(text: string | null): boolean {
  return text === SERVER_AI_UNAVAILABLE_MSG;
}

export function NoteDetail() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    getNote(id)
      .then(setNote)
      .catch(() => setError("Failed to load note"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page"><p>Loading…</p></div>;
  if (error || !note) {
    return (
      <div className="page">
        <p className="error">{error || "Note not found"}</p>
        <Link to="/">Back to notes</Link>
      </div>
    );
  }

  const patient = note.patient;
  const transcriptionContent = note.transcribedText;
  const showTranscriptionUnavailable =
    transcriptionContent && isUnavailablePlaceholder(transcriptionContent);
  const hasContent = note.summary || note.transcribedText || note.rawInput;

  return (
    <div className="page note-detail-page">
      <div className="note-detail-layout">
        <section className="note-detail-content">
          <header className="note-detail-header">
            <Link to="/">← Notes</Link>
            <time className="note-detail-date">{formatDate(note.createdAt)}</time>
          </header>

          {!hasContent ? (
            <p className="muted">No content for this note.</p>
          ) : (
            <>
              {note.summary && (
                <div className="note-block">
                  <h2>SOAP / Summary</h2>
                  <pre className="note-body soap">{note.summary}</pre>
                </div>
              )}
              {(showTranscriptionUnavailable || note.transcribedText || note.rawInput) && (
                <div className="note-block">
                  <h2>{note.transcribedText ? "Transcription" : "Raw input"}</h2>
                  {showTranscriptionUnavailable ? (
                    <p className="muted note-unavailable">
                      Transcription was not available (no API or quota). New audio notes will try
                      transcribing in your browser instead.
                    </p>
                  ) : (
                    <pre className="note-body">{note.transcribedText ?? note.rawInput}</pre>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        <aside className="note-detail-sidebar">
          <h3>Patient</h3>
          {patient ? (
            <dl className="patient-meta">
              <dt>Name</dt>
              <dd>{patient.name}</dd>
              <dt>ID (MRN)</dt>
              <dd>{patient.patientId}</dd>
              <dt>Date of birth</dt>
              <dd>{formatDob(patient.dateOfBirth)}</dd>
            </dl>
          ) : (
            <p className="muted">Patient data unavailable.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
