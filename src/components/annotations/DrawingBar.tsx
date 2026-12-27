// ============================================
// DrawingBar — thin strip with highlighter, pen and eraser
// ============================================
// Lies above the toolbar, so the page stays visible, also on phones.
// ============================================
import { lazy, Suspense, useState } from "react";
import { Eraser, Highlighter, Pen, Trash2, Undo2, X } from "lucide-react";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useBookStore } from "@/store/useBookStore";
import { useResponsive } from "@/hooks/useResponsive";
import { getVisiblePages } from "@/utils/pageCalculations";
import { HIGHLIGHT_COLORS, PEN_COLORS, PEN_WIDTHS } from "@/types/drawing.types";

const BoardColorPicker = lazy(() => import("@/components/slides/BoardColorPicker"));

const TOOLS = [
  { id: "highlighter", label: "Highlighter", Icon: Highlighter },
  { id: "pen", label: "Pen", Icon: Pen },
  { id: "eraser", label: "Eraser", Icon: Eraser },
] as const;

const BTN =
  "flex h-11 min-w-10 max-sm:min-w-[min(9vw,40px)] shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-35";

export default function DrawingBar() {
  const { activeTool, highlightColor, penColor, penWidth, strokes, setTool, setColor, setPenWidth, setPageStrokes, undo } =
    useDrawingStore();
  const { currentPage, viewMode, totalPages } = useBookStore();
  const { isMobile } = useResponsive();
  const [clearing, setClearing] = useState(false);
  if (activeTool === "none") return null;

  const pages = getVisiblePages(currentPage, viewMode, totalPages);
  const marked = pages.filter((p) => strokes[p]?.length);
  const presets = activeTool === "highlighter" ? HIGHLIGHT_COLORS : PEN_COLORS;
  const color = activeTool === "highlighter" ? highlightColor : penColor;
  const clear = (list: number[]) => {
    list.forEach((p) => setPageStrokes(p, []));
    setClearing(false);
  };

  return (
    <div
      role="toolbar"
      aria-label="Drawing"
      className="fixed left-[var(--side-w)] right-0 bottom-[calc(var(--dock)+16px)] z-[85] mx-auto flex w-fit max-w-[98vw] flex-wrap items-center justify-center gap-0.5 rounded-2xl border border-slate-200 bg-white px-1.5 max-sm:gap-0 max-sm:px-1 py-0.5 shadow-xl"
    >
      {clearing ? (
        <>
          <span className="px-2 text-sm font-medium text-slate-800">Clear:</span>
          {marked.map((p) => (
            <button key={p} type="button" onClick={() => clear([p])} className={`${BTN} px-3 text-sm font-semibold text-red-700`}>Page {p}</button>
          ))}
          {marked.length > 1 && (
            <button type="button" onClick={() => clear(marked)} className={`${BTN} px-3 text-sm font-semibold text-red-700`}>Both</button>
          )}
          <button type="button" onClick={() => setClearing(false)} className={`${BTN} px-3 text-sm font-semibold`}>Cancel</button>
        </>
      ) : (
        <>
          {TOOLS.map(({ id, label, Icon }) => (
            <button key={id} type="button" title={label} aria-label={label} aria-pressed={activeTool === id} onClick={() => setTool(id)} className={`${BTN} ${activeTool === id ? "bg-brand-100 text-brand-700" : ""}`}>
              <Icon size={20} />
            </button>
          ))}
          <span className="mx-1 h-6 w-px bg-slate-200 max-sm:hidden" />
          {activeTool !== "eraser" && (
            <>
              {presets.map((p) => (
                <button key={p.color} type="button" title={p.name} aria-label={p.name} aria-pressed={p.color === color} onClick={() => setColor(p.color)} className="flex h-11 w-9 max-sm:w-[min(9vw,40px)] items-center justify-center">
                  <span className={`h-7 w-7 rounded-full border border-slate-300 ${p.color === color ? "ring-2 ring-brand-500 ring-offset-2" : ""}`} style={{ background: p.color.slice(0, 7) }} />
                </button>
              ))}
              {!isMobile && (
                <Suspense>
                  <BoardColorPicker label="More colours" color={color} onChange={setColor} presets={presets.map((p) => p.color)} pageColors={[color]} alpha />
                </Suspense>
              )}
              {activeTool === "pen" &&
                PEN_WIDTHS.map((w, i) => (
                  <button key={w} type="button" aria-label={["Thin", "Medium", "Thick"][i]} title={["Thin", "Medium", "Thick"][i]} aria-pressed={w === penWidth} onClick={() => setPenWidth(w)} className={`${BTN} min-w-9 ${w === penWidth ? "bg-brand-100" : ""}`}>
                    <span className="rounded-full bg-slate-800" style={{ width: 5 + i * 5, height: 5 + i * 5 }} />
                  </button>
                ))}
              <span className="mx-1 h-6 w-px bg-slate-200 max-sm:hidden" />
            </>
          )}
          <button type="button" title="Undo" aria-label="Undo" onClick={() => undo(pages)} className={BTN}><Undo2 size={20} /></button>
          <button type="button" title="Clear page" aria-label="Clear page" disabled={!marked.length} onClick={() => setClearing(true)} className={BTN}><Trash2 size={20} /></button>
          <button type="button" title="Done" aria-label="Done drawing" onClick={() => setTool("none")} className={BTN}><X size={20} /></button>
        </>
      )}
    </div>
  );
}
