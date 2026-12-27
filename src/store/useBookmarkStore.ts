import { create } from "zustand";
import { getStorageItem, setStorageItem } from "@/utils/storage";

interface BookmarkState {
  bookmarks: number[];
  /** Pages that lie open together count as one. Returns whether they are bookmarked now. */
  toggleBookmark: (pages: number[]) => boolean;
  /** Load the bookmarks of the open book. */
  rehydrate: () => void;
}

export const useBookmarkStore = create<BookmarkState>((set, get) => ({
  bookmarks: [],
  toggleBookmark: (pages) => {
    const { bookmarks } = get();
    const others = bookmarks.filter((p) => !pages.includes(p));
    const isAdded = others.length === bookmarks.length;
    const updated = isAdded ? [...bookmarks, pages[0]!].sort((a, b) => a - b) : others;
    setStorageItem("bookmarks", updated);
    set({ bookmarks: updated });
    return isAdded;
  },
  rehydrate: () => set({ bookmarks: getStorageItem<number[]>("bookmarks", []) }),
}));
