# AI Scribe Notes Management Tool

A lightweight clinical notes app that lets you create and view notes linked to patients. Enter notes as **text** or **recorded audio**. Audio is transcribed **in the browser** (free, no API key) using Transformers.js; the server can optionally add a SOAP-style summary when an OpenAI key is set. Built for local use as part of a home healthcare compliance-style workflow.

---

## Table of Contents

- [Quick Start](#quick-start)
- [How It Works](#how-it-works)
- [Prerequisites](#prerequisites)
- [Setup & Run](#setup--run)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Assumptions & Notes](#assumptions--notes)

---

## Quick Start

1. **Install dependencies** (Node.js 18+ and PostgreSQL required):
   ```bash
   npm install
   cd server && npm install && cd ..
   cd client && npm install && cd ..
   ```

2. **Create the database** in PostgreSQL (e.g. in SQL Shell or pgAdmin):
   ```sql
   CREATE DATABASE ai_scribe;
   ```

3. **Configure the server** — copy `server/.env.example` to `server/.env` and set:
   - `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/ai_scribe`
   - `OPENAI_API_KEY=sk-...` (optional; used only for SOAP summaries)

4. **Initialize the database and seed patients**:
   ```bash
   cd server
   npx prisma db push
   npx prisma generate
   npm run seed
   ```

5. **Run the app** — in two terminals:
   - Terminal 1: `cd server && npm run dev`
   - Terminal 2: `cd client && npm run dev`

   Open **http://localhost:5173** in your browser.

---

## How It Works

### Overview

The app is a **React frontend** talking to a **Node.js/Express API**. Data is stored in **PostgreSQL** via Prisma. **Audio transcription** runs **in the browser** (free) using [Transformers.js](https://github.com/xenova/transformers.js) with the Whisper-tiny.en model. **OpenAI** is optional and used only for SOAP-style summaries when an API key is set.

### User Flows

| Action | What happens |
|--------|----------------|
| **Create a text note** | You pick a patient and type or paste text. On submit, the backend saves the note and optionally sends the text to GPT for a SOAP summary (if `OPENAI_API_KEY` is set). |
| **Create an audio note** | You pick a patient and record with the mic. The **browser** transcribes the audio using Whisper-tiny (Transformers.js); the resulting text is sent to the server via `POST /notes`. The server saves the note and may add a SOAP summary when an OpenAI key is available. No audio file is sent to the server for transcription. |
| **View notes** | The list shows all notes with patient name, date, and a short preview. Clicking a note opens a detail view: full content (transcription/summary) on the left, patient info (name, ID, DOB) in a sidebar on the right. |

### Data Model

- **Patients** — Seeded with a few mock patients (name, date of birth, external ID). Each note belongs to one patient.
- **Notes** — Each note has:
  - **rawInput**: the main text (typed by the user or the browser-transcribed audio).
  - **transcribedText**: used when the server performs transcription (e.g. via `POST /notes/upload`); for UI-recorded audio this is typically empty.
  - **summary**: SOAP-style summary from GPT when the server has an active OpenAI key.

### Audio transcription (browser, free)

Audio notes are transcribed **in the browser** using Transformers.js with the **Whisper-tiny.en** model. The first time you use it, the model (~40MB) is downloaded from Hugging Face and cached; after that, transcription runs locally with no server call or API key. The app is configured so all model loads go to Hugging Face (no same-origin `/models/` requests that could return HTML). No OpenAI key is required for audio-to-text.

### SOAP summary (optional, OpenAI)

When `OPENAI_API_KEY` is set, the server can generate a brief SOAP (Subjective, Objective, Assessment, Plan) summary for text and audio notes. Without a key or with quota exceeded, notes are still saved; only the summary field is empty or omitted.

### Tech Stack Summary

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, TypeScript, React Router |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| Audio → text | Transformers.js (Whisper-tiny.en) in the browser; no API key needed |
| Text → SOAP | OpenAI GPT-4o-mini (optional, server-side) |

---

## Prerequisites

- **Node.js** 18 or newer
- **PostgreSQL** (local or remote instance)
- **OpenAI API key** (optional): [Create one](https://platform.openai.com/api-keys) if you want SOAP summaries. Audio transcription works in the browser without any API key.

---

## Setup & Run

### Step 1: Clone and install

```bash
git clone <your-repo-url>
cd LIME
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
```

### Step 2: Create the PostgreSQL database

You need a database named `ai_scribe` (or another name; then set it in `DATABASE_URL`).

**Option A — SQL Shell (psql)**  
If PostgreSQL is installed, open **SQL Shell (psql)** from the Start Menu (Windows) or run `psql -U postgres`. Then:

```sql
CREATE DATABASE ai_scribe;
\q
```

**Windows:** If `psql` is not in your PATH, use the full path (adjust the version number if needed):

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres
```

**Option B — pgAdmin**  
Right‑click **Databases** → **Create** → **Database** → name: `ai_scribe` → Save.

**Option C — Install PostgreSQL**  
Download the [Windows installer](https://www.postgresql.org/download/windows/), install, set the `postgres` password, then use Option A or B to create `ai_scribe`.

### Step 3: Configure environment

```bash
cd server
copy .env.example .env   # Windows
# or: cp .env.example .env   # macOS/Linux
```

Edit `server/.env`:

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:YOUR_PASSWORD@localhost:5432/ai_scribe` |
| `PORT` | Server port (optional) | `4000` |
| `OPENAI_API_KEY` | OpenAI API key (optional) | `sk-...` |

### Step 4: Initialize database and seed patients

From the `server` folder:

```bash
npx prisma db push
npx prisma generate
npm run seed
```

You should see: `Seeded 3 patients.`

### Step 5: Start the application

**Terminal 1 — Backend**

```bash
cd server
npm run dev
```

Expected: `Server running at http://localhost:4000`

**Terminal 2 — Frontend**

```bash
cd client
npm run dev
```

Expected: local URL such as `http://localhost:5173`

**Alternative (from repo root):**  
`npm run dev` starts both server and client if `concurrently` is installed.

| URL | Purpose |
|-----|--------|
| http://localhost:5173 | React app (use this in the browser) |
| http://localhost:4000 | Backend API |

---

## API Reference

Base URL: `http://localhost:4000/api`

### Patients

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/patients` | List all patients |
| GET | `/patients/:id` | Get one patient (includes recent notes) |

### Notes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notes` | List all notes (with patient name, id, patientId) |
| GET | `/notes/:id` | Get one note with full patient details |
| POST | `/notes` | Create note from text. Body: `{ "patientId": string, "text": string }`. The UI uses this for both typed text and for browser-transcribed audio (text = transcription result). |
| POST | `/notes/upload` | Create note from uploaded audio file (server transcribes with OpenAI Whisper if key is set). Optional; the in-app flow uses browser transcription and POST `/notes` instead. |

### Example responses

**Patient:**  
`{ "id", "name", "dateOfBirth", "patientId", "createdAt", "updatedAt" }`

**Note:**  
`{ "id", "patientId", "rawInput", "transcribedText", "summary", "createdAt", "updatedAt", "patient?" }`

---

## Project Structure

```
LIME/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── api.ts             # Fetch wrappers for /api
│   │   ├── transcribeLocal.ts # Browser transcription (Transformers.js, Whisper-tiny.en)
│   │   ├── App.tsx            # Router and layout
│   │   ├── main.tsx
│   │   ├── types.ts           # Patient, Note types
│   │   └── pages/
│   │       ├── NoteList.tsx   # List of notes with preview
│   │       ├── NoteDetail.tsx # Single note + patient sidebar
│   │       └── NewNote.tsx    # Form: patient, text or mic recording
│   └── index.html
├── server/                    # Express backend
│   ├── prisma/
│   │   ├── schema.prisma      # Patient, Note models
│   │   └── seed.ts            # Seeds 3 mock patients
│   └── src/
│       ├── index.ts           # App entry, CORS, routes
│       ├── lib/prisma.ts      # Prisma client singleton
│       ├── routes/
│       │   ├── patients.ts    # GET /patients, GET /patients/:id
│       │   └── notes.ts       # CRUD + POST /notes/upload
│       └── services/
│           └── ai.ts          # Optional: Whisper (upload), SOAP summary (OpenAI)
├── package.json               # Root scripts (e.g. npm run dev)
└── README.md
```

---

## Assumptions & Notes

- **No authentication** — for local/demo use only.
- **Audio**: Recorded in the browser via the mic; transcribed in the browser (Transformers.js). No audio file is sent to the server in the default flow. The server’s `POST /notes/upload` remains available for API clients that send audio (server uses OpenAI Whisper when a key is set).
- **SOAP**: One generic prompt; no per-org or custom templates.
- **No OpenAI required**: Audio-to-text is free and in-browser. OpenAI is optional and used only for SOAP summaries.
- **No Docker** — run with Node and a local (or remote) PostgreSQL instance.

---

## License

MIT
