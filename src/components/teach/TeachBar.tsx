// ============================================
// TeachBar — tools for teaching at the smartboard
// ============================================
// Large buttons (56px and up) at the bottom, within reach of every teacher.
// ============================================
import type { ReactNode } from "react";
import {
  AlarmClock, ArrowLeft, ArrowRight, Blinds, Pen, Presentation, Sun, X,
} from "lucide-react";
import { useResponsive } from "@/hooks/useResponsive";
import { useBookStore } from "@/store/useBookStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useUIStore, type TeachTool } from "@/store/useUIStore";
import { getVisiblePages } from "@/utils/pageCalculations";

export default function TeachBar() {
  const { teachTool, isTimerOpen, set: setUI, stopTeaching } = useUIStore();
  const { isMobile, isLandscape } = useResponsive();
  const isSideways = isMobile && isLandscape;
  const { currentPage, viewMode, totalPages, nextPage, prevPage } = useBookStore();
  const { activeTool, setTool } = useDrawingStore();
  const pages = getVisiblePages(currentPage, viewMode, totalPages);
  const choose = (tool: TeachTool) => {
    setTool("none");
    setUI({ teachTool: teachTool === tool && activeTool === "none" ? null : tool });
  };
  const exit = () => {
    setTool("none");
    stopTeaching();
  };

  return (
    <footer id="teach-bar" className={`fixed bottom-0 left-0 z-[82] flex bg-slate-900 text-white [scrollbar-width:none] ${
      isSideways
        ? "top-0 w-[var(--side-w)] overflow-y-auto pb-[var(--safe-b)] pl-[var(--safe-l)] pt-[var(--safe-t)] [&_button]:h-auto [&_button]:min-h-9 [&_button]:min-w-0 [&_button]:flex-1 [&_button]:gap-0 [&_button]:rounded-md [&_button]:px-0 [&_button]:text-[10px] [&_svg]:h-5 [&_svg]:w-5"
        : "right-0 h-[var(--teach-h)] items-center overflow-x-auto px-2 pb-[var(--safe-b)] max-md:px-0"
    }`}>
      <div className={isSideways ? "flex min-h-full w-full flex-col" : "mx-auto flex items-center gap-1 max-md:w-full max-md:gap-0"}>
        <Big label="Back" onClick={prevPage} disabled={currentPage <= 1}><ArrowLeft /></Big>
        <Big label="Spotlight" active={teachTool === "spotlight"} onClick={() => choose("spotlight")}><Sun /></Big>
        <Big label="Curtain" active={teachTool === "curtain"} onClick={() => choose("curtain")}><Blinds /></Big>
        <Big label="Pen" active={activeTool !== "none"} onClick={() => setTool(activeTool === "none" ? "pen" : "none")}><Pen /></Big>
        <Big label="Timer" active={isTimerOpen} onClick={() => setUI({ isTimerOpen: !isTimerOpen })}><AlarmClock /></Big>
        <Big label="Board" onClick={() => setUI({ isSlideBoardOpen: true })}><Presentation /></Big>
        <Big label="Next" onClick={nextPage} disabled={pages[pages.length - 1]! >= totalPages}><ArrowRight /></Big>
        <Big label="Exit" onClick={exit}><X /></Big>
      </div>
    </footer>
  );
}

function Big({ label, active, disabled, onClick, children }: {
  label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-[calc(var(--teach-h)-var(--safe-b)-12px)] min-w-[68px] shrink-0 max-md:min-w-0 max-md:flex-1 max-md:px-0 max-md:text-[10px] max-md:[&_svg]:h-6 max-md:[&_svg]:w-6 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs font-semibold disabled:opacity-35 [&_svg]:h-7 [&_svg]:w-7 ${
        active ? "bg-white text-slate-900" : "hover:bg-white/15"
      }`}
    >
      {children}
      {label}
    </button>
  );
}
