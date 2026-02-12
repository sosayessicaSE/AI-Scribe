import { Routes, Route, Link } from "react-router-dom";
import { NoteList } from "./pages/NoteList";
import { NoteDetail } from "./pages/NoteDetail";
import { NewNote } from "./pages/NewNote";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="app-title">
          AI Scribe Notes
        </Link>
        <nav>
          <Link to="/">Notes</Link>
          <Link to="/new">New Note</Link>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<NoteList />} />
          <Route path="/new" element={<NewNote />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
        </Routes>
      </main>
    </div>
  );
}
