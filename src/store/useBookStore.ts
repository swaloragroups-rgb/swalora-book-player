// ============================================
// Book Store — page navigation and view mode
// ============================================

import { create } from "zustand";
import { clampPage, getPageImagePath, getSpreadStart } from "@/utils/pageCalculations";
import { getStorageItem, setStorageItem } from "@/utils/storage";

interface BookState {
  currentPage: number;
  viewMode: "single" | "double";
  totalPages: number;

  initialize: (totalPages: number, startPage?: number) => void;
  setPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  setViewMode: (mode: "single" | "double") => void;
}

export const useBookStore = create<BookState>((set, get) => ({
  currentPage: 1,
  viewMode: "double",
  totalPages: 1,

  initialize: (totalPages, startPage) => {
    const saved = clampPage(Number(getStorageItem("last_page", 1)) || 1, totalPages);
    set({
      totalPages,
      viewMode: window.innerWidth > window.innerHeight ? "double" : "single",
      // A link opens its page; otherwise the book opens where the reader stopped.
      currentPage: clampPage(startPage ?? saved, totalPages),
    });
  },

  setPage: (page) => {
    const clamped = clampPage(page, get().totalPages);
    set({ currentPage: clamped });
    setStorageItem("last_page", clamped);
    try {
      // Read in index.html, which does not know the book ID yet: one per folder.
      localStorage.setItem(`first_image ${location.pathname}`, getPageImagePath(clamped));
    } catch {
      // only makes the next start a little slower
    }
  },

  nextPage: () => {
    const { currentPage, viewMode, totalPages, setPage } = get();
    if (viewMode === "single") return setPage(currentPage + 1);
    const start = getSpreadStart(currentPage);
    const next = start === 1 ? 2 : start + 2;
    if (next <= totalPages) setPage(next);
  },

  prevPage: () => {
    const { currentPage, viewMode, setPage } = get();
    setPage(viewMode === "single" ? currentPage - 1 : getSpreadStart(currentPage) - 2);
  },

  setViewMode: (mode) => set({ viewMode: mode }),
}));
