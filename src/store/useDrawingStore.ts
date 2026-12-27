// ============================================
// Drawing Store — highlighter, pen and eraser marks, saved in IndexedDB
// ============================================
import { create } from "zustand";
import { HIGHLIGHT_COLORS, PEN_COLORS, PEN_WIDTHS, type DrawingTool, type Stroke } from "@/types/drawing.types";
import { getDbItem, getStorageItem, removeStorageItem, setDbItem } from "@/utils/storage";
import { convertOldDrawings } from "@/utils/oldDrawings";

type Strokes = Record<number, Stroke[]>;

interface DrawingState {
  activeTool: DrawingTool;
  highlightColor: string;
  penColor: string;
  penWidth: number;
  strokes: Strokes;
  /** What each changed page looked like before the change, newest last. */
  history: { page: number; before: Stroke[] }[];

  setTool: (tool: DrawingTool) => void;
  setColor: (color: string) => void;
  setPenWidth: (width: number) => void;
  setPageStrokes: (page: number, strokes: Stroke[]) => void;
  /** Takes back the last change on one of these pages. */
  undo: (pages: number[]) => void;
  rehydrate: () => Promise<void>;
}

const HISTORY_LIMIT = 60;
const VERSION = 2; // 1 was Fabric.js JSON with screen pixels, in localStorage

const NO_STROKES: Stroke[] = [];
export const selectStrokes = (page: number) => (s: DrawingState) => s.strokes[page] ?? NO_STROKES;

export const useDrawingStore = create<DrawingState>((set, get) => {
  const change = (page: number, strokes: Stroke[]) => {
    const updated = { ...get().strokes };
    if (strokes.length) updated[page] = strokes;
    else delete updated[page];
    set({ strokes: updated });
    void setDbItem("drawings", { version: VERSION, strokes: updated });
  };
  return {
    activeTool: "none",
    highlightColor: HIGHLIGHT_COLORS[3]!.color,
    penColor: PEN_COLORS[0]!.color,
    penWidth: PEN_WIDTHS[1]!,
    strokes: {},
    history: [],

    setTool: (tool) => set({ activeTool: tool }),
    setColor: (color) =>
      set(get().activeTool === "highlighter" ? { highlightColor: color } : { penColor: color }),
    setPenWidth: (penWidth) => set({ penWidth }),

    setPageStrokes: (page, strokes) => {
      const before = get().strokes[page] ?? NO_STROKES;
      set((s) => ({ history: [...s.history, { page, before }].slice(-HISTORY_LIMIT) }));
      change(page, strokes);
    },

    undo: (pages) => {
      const { history, strokes } = get();
      const index = history.findLastIndex((step) => pages.includes(step.page));
      if (index >= 0) {
        const step = history[index]!;
        set({ history: history.filter((_, i) => i !== index) });
        change(step.page, step.before);
        return;
      }
      // Marks from an earlier visit: remove the last one.
      const page = pages.findLast((p) => strokes[p]?.length);
      if (page) change(page, strokes[page]!.slice(0, -1));
    },

    rehydrate: async () => {
      set({ strokes: {}, history: [], activeTool: "none" });
      const saved = await getDbItem<{ version: number; strokes: Strokes } | null>("drawings", null);
      if (saved) {
        set({ strokes: saved.strokes });
        return;
      }
      const old = getStorageItem<Record<number, string>>("canvas_data", {});
      if (!Object.keys(old).length) return;
      const strokes = convertOldDrawings(old);
      set({ strokes });
      if (await setDbItem("drawings", { version: VERSION, strokes })) removeStorageItem("canvas_data");
    },
  };
});
