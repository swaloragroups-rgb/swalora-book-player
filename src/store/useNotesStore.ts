// ============================================
// Notes Store — sticky notes on pages, saved in IndexedDB
// ============================================
import { create } from "zustand";
import type { Note } from "@/types/notes.types";
import { getDbItem, setDbItem } from "@/utils/storage";

interface NotesState {
  notes: Note[];
  /** The note that is open for writing. */
  activeNoteId: string | null;
  /** On: the next tap on a page puts a note there. */
  isPlacing: boolean;
  addNote: (note: Pick<Note, "pageNum" | "posX" | "posY">) => void;
  updateNote: (id: string, text: string) => void;
  deleteNote: (id: string) => void;
  /** Close the open note; a note left empty is removed. */
  closeNote: () => void;
  setActiveNoteId: (id: string | null) => void;
  setPlacing: (on: boolean) => void;
  rehydrate: () => Promise<void>;
}

export const useNotesStore = create<NotesState>((set, get) => {
  const save = (notes: Note[]) => {
    set({ notes });
    void setDbItem("notes", notes);
  };
  return {
    notes: [],
    activeNoteId: null,
    isPlacing: false,
    addNote: (place) => {
      const now = Date.now();
      const id = `note_${now}_${Math.random().toString(36).slice(2, 9)}`;
      save([...get().notes, { ...place, id, text: "", createdAt: now, updatedAt: now }]);
      set({ activeNoteId: id, isPlacing: false });
    },
    updateNote: (id, text) =>
      save(get().notes.map((n) => (n.id === id ? { ...n, text, updatedAt: Date.now() } : n))),
    deleteNote: (id) => {
      save(get().notes.filter((n) => n.id !== id));
      if (get().activeNoteId === id) set({ activeNoteId: null });
    },
    closeNote: () => {
      const { notes, activeNoteId } = get();
      set({ activeNoteId: null });
      const open = notes.find((n) => n.id === activeNoteId);
      if (open && !open.text.trim()) save(notes.filter((n) => n !== open));
    },
    setActiveNoteId: (id) => {
      if (id !== get().activeNoteId) get().closeNote();
      set({ activeNoteId: id });
    },
    setPlacing: (on) => set({ isPlacing: on }),
    rehydrate: async () => {
      set({ notes: [], activeNoteId: null, isPlacing: false });
      set({ notes: await getDbItem<Note[]>("notes", []) });
    },
  };
});
