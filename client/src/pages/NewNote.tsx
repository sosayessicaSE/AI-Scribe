import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getPatients, createNoteFromText } from "../api";
import { transcribeBlob } from "../transcribeLocal";
import type { Patient } from "../types";

type InputMode = "text" | "audio";

export function NewNote() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState("");
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState("");

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    getPatients().then(setPatients).catch(() => setError("Failed to load patients"));
  }, []);

  // Cleanup stream and interval on unmount or when stopping
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startRecording = async () => {
    setError("");
    setPermissionError(null);
    setRecordingBlob(null);
    setRecordingDuration(0);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (chunksRef.current.length > 0) {
          setRecordingBlob(new Blob(chunksRef.current, { type: mimeType }));
        }
        if (durationIntervalRef.current) {
          clearInterval(durationIntervalRef.current);
          durationIntervalRef.current = null;
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setIsRecording(true);

      const start = Date.now();
      durationIntervalRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - start) / 1000));
      }, 1000);
    } catch (err) {
      setPermissionError(
        err instanceof Error ? err.message : "Microphone access was denied or is unavailable."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const clearRecording = () => {
    setRecordingBlob(null);
    setRecordingDuration(0);
    setPermissionError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!patientId) {
      setError("Please select a patient.");
      return;
    }

    if (inputMode === "audio" && recordingBlob) {
      setLoading(true);
      setLoadingMessage("Processing…");
      try {
        const text = await transcribeBlob(recordingBlob);
        const note = await createNoteFromText(patientId, text);
        navigate(`/notes/${note.id}`);
      } catch (fallbackErr) {
        console.error("Browser transcription failed:", fallbackErr);
        const placeholder =
          "Audio was recorded but transcription could not be completed. You can edit this note or record again.";
        try {
          const note = await createNoteFromText(patientId, placeholder);
          navigate(`/notes/${note.id}`);
        } catch (e) {
          setError("Could not save note. Please try again.");
        }
      } finally {
        setLoading(false);
        setLoadingMessage("");
      }
      return;
    }

    if (inputMode === "text") {
      if (!text.trim()) {
        setError("Enter note text or record audio.");
        return;
      }
      setLoading(true);
      try {
        const note = await createNoteFromText(patientId, text);
        navigate(`/notes/${note.id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create note");
      } finally {
        setLoading(false);
      }
    } else {
      setError("Please record audio first, or switch to text input.");
    }
  };

  const hasAudioReady = inputMode === "audio" && recordingBlob !== null;

  return (
    <div className="page new-note-page">
      <h1>New Note</h1>
      <form className="note-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="patient">Patient</label>
          <select
            id="patient"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            required
          >
            <option value="">Select a patient</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.patientId})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Input type</label>
          <div className="input-type-tabs">
            <label className="tab">
              <input
                type="radio"
                name="inputType"
                checked={inputMode === "text"}
                onChange={() => setInputMode("text")}
              />
              Text
            </label>
            <label className="tab tab-audio">
              <input
                type="radio"
                name="inputType"
                checked={inputMode === "audio"}
                onChange={() => setInputMode("audio")}
              />
              <span className="tab-icon" aria-hidden>🎤</span>
              Audio
            </label>
          </div>
        </div>

        {inputMode === "text" ? (
          <div className="form-group">
            <label htmlFor="text">Note text</label>
            <textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder="Type or paste clinical note content..."
            />
          </div>
        ) : (
          <div className="form-group audio-recorder">
            <label>Record audio</label>
            <p className="audio-hint">Allow microphone access when prompted, then start recording.</p>

            {permissionError && (
              <p className="form-error permission-error">{permissionError}</p>
            )}

            <div className="mic-controls">
              {!isRecording && !recordingBlob && (
                <button
                  type="button"
                  className="btn btn-mic"
                  onClick={startRecording}
                  aria-label="Start recording"
                >
                  <MicIcon />
                  <span>Start recording</span>
                </button>
              )}
              {isRecording && (
                <button
                  type="button"
                  className="btn btn-mic recording"
                  onClick={stopRecording}
                  aria-label="Stop recording"
                >
                  <MicIcon />
                  <span>Stop recording ({recordingDuration}s)</span>
                </button>
              )}
              {!isRecording && recordingBlob && (
                <div className="recording-done">
                  <span className="recording-badge">
                    <MicIcon /> Recording ready ({recordingDuration}s)
                  </span>
                  <button type="button" className="btn btn-secondary" onClick={clearRecording}>
                    Record again
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {error && <p className="form-error">{error}</p>}
        <button
          type="submit"
          disabled={loading || (inputMode === "audio" && !hasAudioReady)}
          className="btn btn-primary"
        >
          {loading ? loadingMessage || "Processing…" : "Submit Note"}
        </button>
      </form>
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      className="mic-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}
