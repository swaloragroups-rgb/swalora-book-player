// ============================================
// Toolbar — bottom bar on tablets and computers (phones: PhoneBar)
// ============================================
import { useState } from "react";
import { BookOpen, FileText, Highlighter, Maximize, Menu, Minimize, Presentation, SquarePen, StickyNote } from "lucide-react";
import { useBookStore } from "@/store/useBookStore";
import { useBookTools } from "@/hooks/useBookTools";
import { useFullscreen } from "@/hooks/useFullscreen";
import { getVisiblePages } from "@/utils/pageCalculations";
import BarButton from "./BarButton";

export default function Toolbar() {
  const { viewMode, setViewMode } = useBookStore();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const tools = useBookTools();
  const isDouble = viewMode === "double";

  return (
    <footer id="toolBox" className="no-print fixed bottom-[calc(var(--safe-b)+6px)] left-1/2 z-50 flex h-[var(--bar-h)] w-max max-w-[98vw] -translate-x-1/2 items-center gap-0.5 rounded-2xl border border-slate-200 bg-white px-2 shadow-lg">
      <BarButton id="tool-sidebar" title="Contents" active={tools.isSidebarOpen} onClick={tools.toggleContents}><Menu /></BarButton>
      <PageNumber />
      <Separator />
      <BarButton id="app-tool-highlight" title="Highlight and write" active={tools.isDrawing} onClick={tools.toggleDrawing}><Highlighter /></BarButton>
      <BarButton id="app-tool-note" title="Add a note" active={tools.isPlacing} onClick={tools.toggleNote}><StickyNote /></BarButton>
      <BarButton id="app-tool-slide-board" title="Slide board" onClick={tools.openBoard}><Presentation /></BarButton>
      <BarButton id="tool-bookmode-toggle" title={isDouble ? "Single page" : "Double page"} onClick={() => setViewMode(isDouble ? "single" : "double")}>{isDouble ? <FileText /> : <BookOpen />}</BarButton>
      {document.fullscreenEnabled && (
        <BarButton id="app-btn-fullscreen" title={isFullscreen ? "Exit full screen" : "Full screen"} onClick={toggleFullscreen}>{isFullscreen ? <Minimize /> : <Maximize />}</BarButton>
      )}
      <Separator />
      <button id="app-tool-teach" type="button" onClick={tools.teach} aria-label="Teach" title="Teach: tools for the smartboard" className="flex h-[calc(var(--btn)-4px)] shrink-0 items-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 [&_svg]:h-[1.2rem] [&_svg]:w-[1.2rem]">
        <SquarePen /> Teach
      </button>
    </footer>
  );
}

/** Shows the page numbers on screen; tap to type another. `stacked`: narrow, for phones. */
export function PageNumber({ stacked = false }: { stacked?: boolean }) {
  const { currentPage, totalPages, viewMode, setPage } = useBookStore();
  const [isEditing, setIsEditing] = useState(false);
  const visible = getVisiblePages(currentPage, viewMode, totalPages).join("–");

  if (isEditing) {
    return (
      <input
        type="text"
        inputMode="numeric"
        aria-label="Go to page"
        autoFocus
        placeholder={`1–${totalPages}`}
        // 16px: with less, iPhones zoom the whole page in
        className={`h-10 rounded-lg border border-slate-300 text-center text-base font-semibold outline-none placeholder:text-xs focus:border-brand-500 ${stacked ? "w-full" : "w-20"}`}
        onBlur={() => setIsEditing(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setIsEditing(false);
          if (e.key !== "Enter") return;
          const page = parseInt(e.currentTarget.value, 10);
          if (page >= 1 && page <= totalPages) setPage(page);
          setIsEditing(false);
        }}
      />
    );
  }
  return stacked ? (
    <button type="button" id="page-number" onClick={() => setIsEditing(true)} title="Go to page" className="flex h-full w-full flex-col items-center justify-center whitespace-nowrap leading-tight tabular-nums text-slate-800">
      <span className={`font-bold ${visible.length > 5 ? "text-[11px]" : "text-sm"}`}>{visible}</span>
      <span className="text-[11px] text-slate-600">of {totalPages}</span>
    </button>
  ) : (
    <button type="button" id="page-number" onClick={() => setIsEditing(true)} title="Go to page" className="h-[calc(var(--btn)-4px)] shrink-0 rounded-lg bg-slate-100 px-4 text-sm font-semibold tabular-nums text-slate-800 hover:bg-slate-200">
      {visible} <span className="font-normal text-slate-600">/ {totalPages}</span>
    </button>
  );
}

function Separator() {
  return <span className="mx-1 h-6 w-px bg-slate-200" />;
}
