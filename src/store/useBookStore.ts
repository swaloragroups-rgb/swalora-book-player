// ============================================
// Book Store — Page navigation, zoom, view mode
// ============================================

import { create } from "zustand";
import { clampPage } from "@/utils/pageCalculations";
import { setStorageItem } from "@/utils/storage";

interface BookState {
  currentPage: number;
  viewMode: "single" | "double";
  totalPages: number;
  isConfigLoaded: boolean;

  // Actions
  initialize: (totalPages: number) => void;
  setPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  setViewMode: (mode: "single" | "double") => void;
}

export const useBookStore = create<BookState>((set, get) => ({
  currentPage: 1,
  viewMode: "double",
  totalPages: 1,
  isConfigLoaded: false,

  initialize: (totalPages) => {
    // Always start at page 1 (cover) so the book opens on the cover.
    // This ensures the cover centering logic works on initial load.
    set({
      totalPages,
      currentPage: 1,
      isConfigLoaded: true,
    });
  },

  setPage: (page) => {
    const { totalPages } = get();
    const clamped = clampPage(page, totalPages);
    set({ currentPage: clamped });
    setStorageItem("last_page", clamped);
  },

  nextPage: () => {
    const { currentPage, viewMode, totalPages } = get();
    const step = viewMode === "double" ? 2 : 1;
    const next = Math.min(currentPage + step, totalPages);
    get().setPage(next);
  },

  prevPage: () => {
    const { currentPage, viewMode } = get();
    const step = viewMode === "double" ? 2 : 1;
    const prev = Math.max(currentPage - step, 1);
    get().setPage(prev);
  },

  setViewMode: (mode) => set({ viewMode: mode }),

}));
