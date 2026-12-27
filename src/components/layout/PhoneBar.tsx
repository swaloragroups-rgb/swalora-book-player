// ============================================
// PhoneBar — every button of the book on a phone
// ============================================
// Upright: a bar along the bottom edge. Sideways: a bar down the left edge with
// the logo on top, and no header, so the book has the full height. It scrolls.
// ============================================
import { useState } from "react";
import type { ReactNode } from "react";
import { Bookmark, Highlighter, Maximize, Menu, Minimize, MoreHorizontal, Pencil, Presentation, SquarePen, StickyNote } from "lucide-react";
import { useBookStore } from "@/store/useBookStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useBookmark, useBookTools } from "@/hooks/useBookTools";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useResponsive } from "@/hooks/useResponsive";
import { useTrimmedImage } from "@/hooks/useTrimmedImage";
import { PageNumber } from "./Toolbar";

export default function PhoneBar() {
  const { isLandscape } = useResponsive();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const logo = useTrimmedImage("./img/logo-icon.webp");
  const tools = useBookTools();
  const bookmark = useBookmark();
  const [panel, setPanel] = useState<"marks" | "more" | null>(null);
  const count = useNotesStore((s) => s.notes.length) + useDrawingStore((s) => Object.keys(s.strokes).length);

  /** Closes the panel, whatever is tapped. */
  const then = (action: () => void) => () => {
    setPanel(null);
    action();
  };
  const toggle = (name: typeof panel) => setPanel(panel === name ? null : name);

  return (
    <>
      <footer
        id="toolBox"
        className={`no-print fixed z-50 flex bg-white ${
          isLandscape
            ? "inset-y-0 left-0 w-[var(--side-w)] flex-col border-r-[3px] border-[var(--theme-color)] pl-[var(--safe-l)] pt-[var(--safe-t)] shadow-[4px_0_18px_rgba(15,23,42,.16)]"
            : "inset-x-0 bottom-0 h-[calc(var(--bar-h)+var(--safe-b))] items-stretch rounded-t-2xl border-t-[3px] border-[var(--theme-color)] px-1 pb-[var(--safe-b)] shadow-[0_-4px_18px_rgba(15,23,42,.14)]"
        }`}
      >
        {isLandscape && (
          <button id="logo-back" type="button" onClick={() => window.history.back()} title="Go back" aria-label="Go back" className="flex h-14 shrink-0 items-center justify-center border-b border-slate-200 px-1.5">
            <img src={logo} alt="" className="max-h-10 w-full object-contain" />
          </button>
        )}
        <div className={isLandscape ? "side-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto py-2 pb-[calc(var(--safe-b)+8px)]" : "contents"}>
          <Item id="app-list-bookmark" label={bookmark.label} short="Bookmark" named={isLandscape} pressed={bookmark.isBooked} color="var(--theme-bgcolor-strong)" onClick={then(bookmark.toggle)}>
            <Bookmark fill={bookmark.isBooked ? "currentColor" : "none"} />
          </Item>
          <Item id="app-list-marks" label="Notes and highlights" short="My notes" named={isLandscape} pressed={panel === "marks"} color="var(--theme-active-strong)" count={count} onClick={() => toggle("marks")}><Pencil /></Item>
          <Item id="tool-sidebar" label="Contents" short="Contents" named={isLandscape} pressed={tools.isSidebarOpen} onClick={then(tools.toggleContents)}><Menu /></Item>
          <div className={`flex min-w-0 items-center justify-center ${isLandscape ? "mx-1.5 h-11 shrink-0 rounded-xl bg-slate-100" : "my-[5px] flex-[1.2] rounded-xl bg-slate-100"}`}><PageNumber stacked /></div>
          <Item id="app-tool-highlight" label="Highlight and write" short="Highlight" named={isLandscape} pressed={tools.isDrawing} color="#b45309" onClick={then(tools.toggleDrawing)}><Highlighter /></Item>
          <Item id="app-tool-slide-board" label="Slide board" short="Board" named={isLandscape} color="var(--theme-active-strong)" onClick={then(tools.openBoard)}><Presentation /></Item>
          {isLandscape && (
            <>
              <Item id="app-tool-note" label="Add a note" short="Add note" named pressed={tools.isPlacing} color="#b45309" onClick={then(tools.toggleNote)}><StickyNote /></Item>
              <Item id="app-tool-teach" label="Teach" short="Teach" named onClick={then(tools.teach)}><SquarePen /></Item>
            </>
          )}
          {/* iPhones have no full screen for websites */}
          {document.fullscreenEnabled && (
            <Item id="app-btn-fullscreen" label={isFullscreen ? "Exit full screen" : "Full screen"} short={isFullscreen ? "Exit full" : "Full screen"} named={isLandscape} color="#475569" onClick={then(toggleFullscreen)}>{isFullscreen ? <Minimize /> : <Maximize />}</Item>
          )}
          {!isLandscape && <Item id="tool-more" label="More" short="More" pressed={panel === "more"} color="#475569" onClick={() => toggle("more")}><MoreHorizontal /></Item>}
        </div>
      </footer>

      {panel && (
        <>
          <div className="fixed inset-0 z-[48]" onClick={() => setPanel(null)} />
          <div
            className={`fixed z-[49] max-h-[min(24rem,80dvh)] w-64 max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl ${
              isLandscape
                ? "left-[calc(var(--side-w)+8px)] top-[calc(var(--safe-t)+8px)]"
                : `bottom-[calc(var(--bar-h)+var(--safe-b)+8px)] ${panel === "more" ? "right-2" : "left-2"}`
            }`}
          >
            {panel === "marks" ? (
              <Marks onDone={() => setPanel(null)} />
            ) : (
              <>
                <Row id="app-tool-note" icon={<StickyNote />} label="Add a note" onClick={then(tools.toggleNote)} />
                <Row id="app-tool-teach" icon={<SquarePen />} label="Teach" onClick={then(tools.teach)} />
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}

interface ItemProps {
  id: string;
  label: string;
  /** Name under the icon, when `named`. */
  short: string;
  named?: boolean;
  pressed?: boolean;
  color?: string;
  count?: number;
  onClick: () => void;
  children: ReactNode;
}

function Item({ id, label, short, named = false, pressed, color = "var(--theme-color)", count = 0, onClick, children }: ItemProps) {
  return (
    <button id={id} type="button" title={label} aria-label={label} aria-pressed={pressed} onClick={onClick} className={`group flex min-w-0 flex-col items-center justify-center ${named ? "shrink-0 gap-0.5" : "flex-1"}`}>
      <span
        className="relative flex h-9 w-[min(2.5rem,88%)] items-center justify-center rounded-xl transition-transform duration-150 group-active:scale-90 [&_svg]:h-[21px] [&_svg]:w-[21px]"
        style={pressed ? { background: color, color: "#fff" } : { background: `color-mix(in srgb, ${color} 11%, #fff)`, color }}
      >
        {children}
        {count > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-0.5 text-[10px] font-bold tabular-nums text-white">{count}</span>}
      </span>
      {named && <span className="whitespace-nowrap text-[10px] font-semibold text-slate-700">{short}</span>}
    </button>
  );
}

function Row({ id, icon, label, detail, onClick }: { id?: string; icon: ReactNode; label: string; detail?: string; onClick: () => void }) {
  return (
    <button id={id} type="button" onClick={onClick} className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm font-medium text-slate-800 active:bg-slate-100 [&_svg]:h-5 [&_svg]:w-5 [&_svg]:shrink-0">
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {detail && <span className="shrink-0 text-xs text-slate-600">{detail}</span>}
    </button>
  );
}

/** Pages with highlights, and all notes. */
function Marks({ onDone }: { onDone: () => void }) {
  const setPage = useBookStore((s) => s.setPage);
  const strokes = useDrawingStore((s) => s.strokes);
  const { notes, setActiveNoteId } = useNotesStore();
  const pages = Object.keys(strokes).map(Number).sort((a, b) => a - b);
  const sorted = [...notes].sort((a, b) => a.pageNum - b.pageNum || a.posY - b.posY);
  if (!pages.length && !notes.length) return <p className="px-3 py-6 text-center text-sm text-slate-600">No notes or highlights yet.</p>;
  return (
    <>
      {sorted.map((note) => (
        <Row key={note.id} icon={<StickyNote />} label={note.text.trim() || "Empty note"} detail={`p. ${note.pageNum}`} onClick={() => {
          setPage(note.pageNum);
          onDone();
          window.setTimeout(() => setActiveNoteId(note.id), 50); // changing the page closes notes
        }} />
      ))}
      {pages.map((page) => (
        <Row key={page} icon={<Highlighter />} label={`Highlights on page ${page}`} onClick={() => {
          setPage(page);
          onDone();
        }} />
      ))}
    </>
  );
}
