import { useHotkeys } from "react-hotkeys-hook";
import { useBookStore } from "@/store/useBookStore";
import { useUIStore } from "@/store/useUIStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useFullscreen } from "./useFullscreen";

/** Off while typing (the library ignores form fields) and while a window is open. */
export function useKeyboardShortcuts() {
  const { nextPage, prevPage, setPage, totalPages } = useBookStore();
  const { toggleFullscreen } = useFullscreen();
  const enabled = useUIStore((s) => !s.openItem && s.previewPage === null);
  const options = { preventDefault: true, enabled };

  useHotkeys("right", nextPage, options);
  useHotkeys("left", prevPage, options);
  useHotkeys("home", () => setPage(1), options);
  useHotkeys("end", () => setPage(totalPages), options);
  useHotkeys("f", toggleFullscreen, options);

  useHotkeys("escape", () => {
    const ui = useUIStore.getState();
    useNotesStore.getState().setPlacing(false);
    if (ui.openItem || ui.previewPage !== null) return; // those windows close themselves
    if (useDrawingStore.getState().activeTool !== "none") useDrawingStore.getState().setTool("none");
    else if (ui.teachTool) ui.set({ teachTool: null });
    else ui.closeSidebar();
  });
}
