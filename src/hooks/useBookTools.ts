import { toast } from "sonner";
import { useBookmarkStore } from "@/store/useBookmarkStore";
import { useBookStore } from "@/store/useBookStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useUIStore } from "@/store/useUIStore";
import { getVisiblePages } from "@/utils/pageCalculations";

/** One tap saves the open page, the next removes it. The list is in the contents panel. */
export function useBookmark() {
  const { currentPage, viewMode, totalPages } = useBookStore();
  const { bookmarks, toggleBookmark } = useBookmarkStore();
  const pages = getVisiblePages(currentPage, viewMode, totalPages);
  const isBooked = pages.some((p) => bookmarks.includes(p));
  return {
    isBooked,
    label: isBooked ? "Remove bookmark" : "Bookmark this page",
    toggle: () => {
      const isAdded = toggleBookmark(pages);
      toast(isAdded ? `Page ${pages[0]} bookmarked` : "Bookmark removed", { id: "bookmark", duration: 2000 });
    },
  };
}

/** What the buttons of the bars do. One tool at a time: drawing or placing a note. */
export function useBookTools() {
  const { activeTool, setTool } = useDrawingStore();
  const { isPlacing, setPlacing } = useNotesStore();
  const { isSidebarOpen, openSidebar, closeSidebar, startTeaching, set } = useUIStore();
  return {
    isDrawing: activeTool !== "none",
    isPlacing,
    isSidebarOpen,
    toggleContents: () => (isSidebarOpen ? closeSidebar() : openSidebar("contents")),
    toggleDrawing: () => {
      setPlacing(false);
      setTool(activeTool === "none" ? "highlighter" : "none");
    },
    toggleNote: () => {
      setTool("none");
      setPlacing(!isPlacing);
    },
    openBoard: () => set({ isSlideBoardOpen: true }),
    teach: () => {
      setTool("none");
      setPlacing(false);
      closeSidebar();
      startTeaching();
    },
  };
}
