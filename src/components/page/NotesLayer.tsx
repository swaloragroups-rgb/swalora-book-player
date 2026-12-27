import { useEffect, useRef } from "react";
import { StickyNote, Trash2, X } from "lucide-react";
import { useNotesStore } from "@/store/useNotesStore";
import type { Note } from "@/types/notes.types";

/** Sticky notes of a page. */
export default function NotesLayer({ pageNum }: { pageNum: number }) {
  const allNotes = useNotesStore((s) => s.notes);
  const activeId = useNotesStore((s) => s.activeNoteId);
  const isPlacing = useNotesStore((s) => s.isPlacing);
  const { addNote, setActiveNoteId } = useNotesStore.getState();
  const notes = allNotes.filter((n) => n.pageNum === pageNum);
  if (!notes.length && !isPlacing) return null;

  return (
    <div
      className={`absolute inset-0 z-30 ${isPlacing ? "cursor-copy" : "pointer-events-none"}`}
      onClick={(e) => {
        e.stopPropagation(); // also clicks inside an open note
        if (!isPlacing) return;
        const box = e.currentTarget.getBoundingClientRect();
        addNote({
          pageNum,
          posX: Math.min(0.94, Math.max(0.02, (e.clientX - box.left) / box.width)),
          posY: Math.min(0.95, Math.max(0.02, (e.clientY - box.top) / box.height)),
        });
      }}
      data-notes={pageNum}
    >
      {notes.map((note) => (
        <div key={note.id} className="absolute" style={{ left: `${note.posX * 100}%`, top: `${note.posY * 100}%` }}>
          <button
            type="button"
            aria-label={`Note: ${note.text || "empty"}`}
            title={note.text}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setActiveNoteId(note.id === activeId ? null : note.id)}
            className="pointer-events-auto flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md rounded-br-none bg-amber-300 text-amber-950 shadow-md">
              <StickyNote size={18} />
            </span>
          </button>
          {note.id === activeId && <NoteEditor note={note} />}
        </div>
      ))}
    </div>
  );
}

function NoteEditor({ note }: { note: Note }) {
  const { updateNote, deleteNote, closeNote } = useNotesStore.getState();
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      className="pointer-events-auto absolute z-10 w-52 rounded-lg bg-amber-100 shadow-xl ring-1 ring-amber-300"
      style={{ [note.posX > 0.5 ? "right" : "left"]: 0, [note.posY > 0.6 ? "bottom" : "top"]: 22 }}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <textarea
        ref={ref}
        value={note.text}
        onChange={(e) => updateNote(note.id, e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && closeNote()}
        placeholder="Write a note"
        aria-label="Note"
        rows={4}
        className="block w-full resize-none bg-transparent p-3 text-sm text-amber-950 outline-none placeholder:text-amber-800/70"
      />
      <div className="flex justify-between border-t border-amber-300">
        <button type="button" onClick={() => deleteNote(note.id)} aria-label="Delete note" title="Delete note" className="flex h-10 w-11 items-center justify-center text-red-700 hover:bg-amber-200">
          <Trash2 size={16} />
        </button>
        <button type="button" onClick={closeNote} aria-label="Close note" title="Close" className="flex h-10 w-11 items-center justify-center text-amber-950 hover:bg-amber-200">
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
