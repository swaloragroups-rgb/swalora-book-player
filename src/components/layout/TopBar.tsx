// ============================================
// TopBar — Branded header
// ============================================
// White pill bar with the book's colours: logo and publisher
// name on the left (a click goes one step back), the book title in the centre and the
// bookmark, note and highlight lists on the right.
// Height: --top-h in index.css.
// ============================================

import { useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Highlighter, ChevronRight, StickyNote } from "lucide-react";
import { getBookConfig } from "@/config/book.config";
import { useBookStore } from "@/store/useBookStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useClickOutside } from "@/hooks/useClickOutside";
import { useBookmark } from "@/hooks/useBookTools";
import { useResponsive } from "@/hooks/useResponsive";
import { useTrimmedImage } from "@/hooks/useTrimmedImage";

// Colours from public/data/config.json
const GREEN = "var(--theme-color)";
const BLUE = "var(--theme-color-active)";
const RED = "var(--theme-bgcolor-strong)";
const FONT = "'Nunito', 'Segoe UI', Tahoma, sans-serif";

const LOGO = "./img/logo-icon.webp";

export default function TopBar() {
  const config = getBookConfig();
  const name = [config.publisherName1, config.publisherName2].filter(Boolean);
  const setPage = useBookStore((s) => s.setPage);
  const { isMobile } = useResponsive();
  const logoSrc = useTrimmedImage(LOGO);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const sideWidth = useEqualSideWidth(leftRef, rightRef);

  return (
    <header
      id="topbar"
      className="fixed top-0 left-0 right-0 z-50 no-print h-[calc(var(--top-h)+var(--safe-t))]"
      style={{ fontFamily: FONT }}
    >
      {/* Pill bar */}
      <div className="absolute left-[calc(var(--safe-l)+6px)] right-[calc(var(--safe-r)+6px)] bottom-1.5 top-[calc(var(--safe-t)+4px)] rounded-full bg-white shadow-[0_8px_24px_-10px_rgba(15,23,42,0.35)]">
        {/* Coloured bottom edges that follow the rounded ends */}
        <div className="pointer-events-none absolute inset-y-0 left-0 right-1/2 rounded-l-full border-b-[3px] border-l-[3px] border-l-transparent" style={{ borderBottomColor: GREEN }} />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 right-0 rounded-r-full border-b-[3px] border-r-[3px] border-r-transparent" style={{ borderBottomColor: GREEN }} />

        {/*
          3-column grid: [logo] [title] [buttons]. The side columns share the
          same minimum width, so the title stays centred.
        */}
        <div
          className="relative z-10 grid h-full items-center px-2 sm:px-3"
          style={{
            gridTemplateColumns: `minmax(${sideWidth}px, 1fr) minmax(0, max-content) minmax(${sideWidth}px, 1fr)`,
            gridTemplateRows: "100%", // definite row height → swooshes match the bar exactly
          }}
        >
          {/* Left: publisher logo and name */}
          <div ref={leftRef} className="w-max justify-self-start">
            <button
              id="logo-back"
              type="button"
              onClick={() => window.history.back()}
              title="Go back"
              aria-label="Go back"
              className="flex min-h-11 items-center gap-1 rounded-xl px-1 hover:bg-[var(--theme-color-soft)] sm:gap-3 sm:px-2"
            >
              <img
                src={logoSrc}
                alt=""
                className="block h-8 w-auto max-w-20 shrink-0 object-contain sm:h-10 sm:max-w-[7.5rem]"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
              {name.length > 0 && (
                <span className="hidden flex-col items-start leading-none border-l border-gray-200 pl-3 lg:flex">
                  <span className="flex gap-1.5 text-[1.2rem] font-extrabold tracking-tight whitespace-nowrap">
                    {name.map((part, i) => (
                      <span key={i} style={{ color: i % 2 ? BLUE : GREEN }}>{part}</span>
                    ))}
                  </span>
                  {config.publisherSlogan && (
                    <span className="mt-1 text-xs font-semibold text-gray-600 whitespace-nowrap">{config.publisherSlogan}</span>
                  )}
                </span>
              )}
            </button>
          </div>

          <CenterTitle title={config.subject} layoutKey={sideWidth} />

          {/* Right: bookmark, notes, highlights */}
          <div ref={rightRef} className="flex w-max items-center gap-1 sm:gap-3 justify-self-end">
            {/* On phones these are in PhoneBar. */}
            {!isMobile && (
              <>
                <BookmarkButton />
                <NotesDropdown setPage={setPage} />
                <HighlightsDropdown setPage={setPage} />
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Width of the wider side group, so both side columns can be equal (title stays centred). */
function useEqualSideWidth(
  leftRef: React.RefObject<HTMLDivElement | null>,
  rightRef: React.RefObject<HTMLDivElement | null>,
): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const left = leftRef.current;
    const right = rightRef.current;
    if (!left || !right) return;
    const measure = () => setWidth(Math.ceil(Math.max(left.offsetWidth, right.offsetWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(left);
    ro.observe(right);
    return () => ro.disconnect();
  }, [leftRef, rightRef]);
  return width;
}

// ── Centre title ─────────────────────────────────────────────────────
// [swoosh] [ title ] [swoosh] — the swooshes are fixed-size
// shapes on either side of the title, so a longer title pushes them outward.
// The column width is limited by the grid (never over logo / buttons);
// if the title still doesn't fit, the font shrinks, then wraps onto 2 lines.
// The full name is always shown.
function CenterTitle({ title, layoutKey }: { title: string; layoutKey: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const text = textRef.current;
    const bar = root?.parentElement;
    if (!root || !text || !bar) return;

    // Measure the text only (the underline lives outside the <h1>), so its
    // height is the real text height. 14px is kept free for the underline.
    const fits = () =>
      text.scrollWidth <= text.clientWidth + 1 && text.offsetHeight <= root.clientHeight - 14;

    const fit = () => {
      if (root.clientHeight === 0) return; // not laid out yet (loading / hidden)
      const isSmall = window.innerWidth < 640;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); // more on large screens
      const maxFont = isSmall ? 26 : (34 * rem) / 16;
      const minSingle = isSmall ? 13 : 16;

      text.style.whiteSpace = "nowrap";
      let size = maxFont;
      text.style.fontSize = `${size}px`;
      while (!fits() && size > minSingle) text.style.fontSize = `${--size}px`;
      if (fits()) return;

      text.style.whiteSpace = "normal"; // very long name: wrap onto 2+ lines
      while (!fits() && size > 8) text.style.fontSize = `${--size}px`;
    };

    fit();
    const raf = requestAnimationFrame(fit); // again once the first layout has settled
    const ro = new ResizeObserver(fit);
    ro.observe(bar);
    ro.observe(root);
    document.fonts?.ready.then(fit);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [title, layoutKey]);

  return (
    <div ref={rootRef} className="pointer-events-none relative flex h-full min-w-0 items-stretch">
      {/* swoosh + left shoulder of the tab */}
      <svg viewBox="0 0 72 60" preserveAspectRatio="none" className="h-full w-6 sm:w-10 lg:w-[72px] shrink-0" aria-hidden>
        <defs>
          <linearGradient id="tb-shoulder" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6f6" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <path d="M0 60 C34 60 50 34 64 8 L72 0 L72 60 Z" fill="url(#tb-shoulder)" />
        <path className="hidden sm:block" d="M0 57 C24 57 42 30 64 3 C52 34 36 60 0 60 Z" fill={GREEN} />
      </svg>

      {/* title tab */}
      <div className="relative flex min-w-[48px] sm:min-w-[96px] lg:min-w-[200px] flex-1 items-center justify-center bg-gradient-to-b from-[#fff6f6] to-white px-1 pb-2.5 sm:px-3">
        <div className="relative max-w-full">
          <h1
            ref={textRef}
            id="subject-head"
            title={title}
            className="max-w-full text-center whitespace-nowrap font-black leading-[1.05] tracking-tight [overflow-wrap:anywhere]"
            style={{ color: RED, fontSize: 34 }}
          >
            {title}
          </h1>
          {/* red underline — grows with the title, kept outside the measured <h1> */}
          <svg
            viewBox="0 0 100 8"
            preserveAspectRatio="none"
            className="absolute -bottom-[9px] left-[12%] h-[7px] w-[76%]"
            aria-hidden
          >
            <path d="M2 6 Q50 -1 98 6" stroke={RED} strokeWidth="3" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>

      {/* swoosh + right shoulder of the tab */}
      <svg viewBox="0 0 72 60" preserveAspectRatio="none" className="h-full w-6 sm:w-10 lg:w-[72px] shrink-0 -scale-x-100" aria-hidden>
        <defs>
          <linearGradient id="tb-shoulder" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6f6" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <path d="M0 60 C34 60 50 34 64 8 L72 0 L72 60 Z" fill="url(#tb-shoulder)" />
        <path className="hidden sm:block" d="M0 57 C24 57 42 30 64 3 C52 34 36 60 0 60 Z" fill={GREEN} />
      </svg>
    </div>
  );
}

// ── Bookmark ─────────────────────────────────────────────────────────
function BookmarkButton() {
  const { isBooked, label, toggle } = useBookmark();
  return (
    <button id="app-list-bookmark" type="button" onClick={toggle} className={COUNTER_BTN} title={label} aria-label={label} aria-pressed={isBooked}>
      <Bookmark size={22} strokeWidth={1.8} fill={isBooked ? "currentColor" : "none"} style={isBooked ? { color: RED } : undefined} />
    </button>
  );
}

// ── Highlights and notes ─────────────────────────────────────────────
function HighlightsDropdown({ setPage }: { setPage: (p: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const strokes = useDrawingStore((s) => s.strokes);
  const pages = Object.keys(strokes).map(Number).sort((a, b) => a - b);
  useClickOutside(ref, () => setOpen(false), open);

  return (
    <div ref={ref} className="relative hidden min-[360px]:block">
      <button id="app-list-highlights" onClick={() => setOpen(!open)} className={COUNTER_BTN} title="Highlighted pages" aria-label="Highlighted pages">
        <Highlighter size={20} strokeWidth={1.8} />
        <CountBadge count={pages.length} id="total-highlights" color={BLUE} />
      </button>
      <AnimatePresence>
        {open && (
          <DropdownPanel title="Highlighted pages" emptyText="No highlights yet.">
            {pages.map((page) => (
              <DropdownItem key={page} label={`Page ${page}`} onClick={() => { setPage(page); setOpen(false); }} />
            ))}
          </DropdownPanel>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotesDropdown({ setPage }: { setPage: (p: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const notes = useNotesStore((s) => s.notes);
  const setActiveNoteId = useNotesStore((s) => s.setActiveNoteId);
  const sorted = [...notes].sort((a, b) => a.pageNum - b.pageNum || a.posY - b.posY);
  useClickOutside(ref, () => setOpen(false), open);

  return (
    <div ref={ref} className="relative">
      <button id="app-list-notes" onClick={() => setOpen(!open)} className={COUNTER_BTN} title="Notes" aria-label="Notes">
        <StickyNote size={20} strokeWidth={1.8} />
        <CountBadge count={notes.length} id="total-notes" color={GREEN} />
      </button>
      <AnimatePresence>
        {open && (
          <DropdownPanel title="Notes" emptyText="No notes yet. Use the note button below.">
            {sorted.map((note) => (
              <DropdownItem
                key={note.id}
                label={note.text.trim() || "Empty note"}
                subtitle={`Page ${note.pageNum}`}
                onClick={() => {
                  setPage(note.pageNum);
                  setOpen(false);
                  window.setTimeout(() => setActiveNoteId(note.id), 50); // changing the page closes notes
                }}
              />
            ))}
          </DropdownPanel>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Shared Sub-Components ────────────────────────────────────────────

const COUNTER_BTN =
  "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-[var(--theme-color-soft)] text-slate-700 transition-colors hover:bg-brand-100";

function CountBadge({ count, id, color }: { count: number; id: string; color: string }) {
  if (!count) return null;
  return (
    <span
      id={id}
      className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white px-1 text-[11px] font-bold text-white tabular-nums"
      style={{ background: color }}
    >
      {count}
    </span>
  );
}

function DropdownPanel({ title, emptyText, children }: { title: string; emptyText: string; children: React.ReactNode[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden z-60"
    >
      <h4 className="border-b border-gray-100 px-4 py-2.5 text-sm font-bold text-slate-900">{title}</h4>
      <div className="max-h-72 overflow-y-auto">
        {children.length ? <ul className="py-1">{children}</ul> : <p className="px-4 py-6 text-center text-sm text-slate-600">{emptyText}</p>}
      </div>
    </motion.div>
  );
}

function DropdownItem({ label, subtitle, onClick }: { label: string; subtitle?: string; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="flex min-h-11 w-full items-center gap-2.5 px-4 py-2 text-left text-sm hover:bg-gray-50">
        <ChevronRight size={14} className="shrink-0 text-[var(--theme-color)]" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-medium text-gray-800">{label}</span>
          {subtitle && <span className="text-xs text-slate-600">{subtitle}</span>}
        </span>
      </button>
    </li>
  );
}
