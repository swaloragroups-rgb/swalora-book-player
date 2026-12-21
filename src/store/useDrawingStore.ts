// ============================================
// Drawing Store — Tool state, canvas data, persistence
// ============================================

import { create } from "zustand";
import type { DrawingTool } from "@/types/drawing.types";
import { getStorageItem, setStorageItem } from "@/utils/storage";

interface DrawingState {
  activeTool: DrawingTool;
  highlightColor: string;
  isToolbarOpen: boolean;
  canvasData: Record<number, string>;

  // Actions
  setTool: (tool: DrawingTool) => void;
  setHighlightColor: (color: string) => void;
  saveCanvas: (pageNum: number, json: string) => void;
  clearCanvas: (pageNum: number) => void;
  toggleToolbar: () => void;
  getHighlightedPageCount: () => number;
  /** Re-read canvas data from localStorage (call after STORAGE_PREFIX is set) */
  rehydrate: () => void;
}

export const useDrawingStore = create<DrawingState>((set, get) => ({
  activeTool: "none",
  highlightColor: "#60a5fa66", // Light blue, 40% opacity
  isToolbarOpen: false,
  canvasData: getStorageItem<Record<number, string>>("canvas_data", {}),

  setTool: (tool) => set({ activeTool: tool }),

  setHighlightColor: (color) => set({ highlightColor: color }),

  saveCanvas: (pageNum, json) => {
    set((s) => {
      const updated = { ...s.canvasData, [pageNum]: json };
      setStorageItem("canvas_data", updated);
      return { canvasData: updated };
    });
  },

  clearCanvas: (pageNum) => {
    set((s) => {
      const updated = { ...s.canvasData };
      delete updated[pageNum];
      setStorageItem("canvas_data", updated);
      return { canvasData: updated };
    });
  },

  toggleToolbar: () => set((s) => ({ isToolbarOpen: !s.isToolbarOpen })),

  getHighlightedPageCount: () => Object.keys(get().canvasData).length,

  rehydrate: () => {
    const fresh = getStorageItem<Record<number, string>>("canvas_data", {});
    set({ canvasData: fresh });
  },
}));
