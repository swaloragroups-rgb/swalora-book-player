// ============================================
// TopBar — Branded header
// ============================================
// White pill bar (green edge left, blue edge right) with the client logo
// and publisher name on the left, the book title in the centre and the
// bookmark / highlight counters + profile on the right.
// Height: 60px mobile, 68px desktop (AppLayout pads content to match).
// ============================================

import { useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, BookmarkCheck, BookmarkPlus, Pencil, ChevronRight, User, X } from "lucide-react";
import { getBookConfig } from "@/config/book.config";
import { useBookStore } from "@/store/useBookStore";
import { useBookmarkStore } from "@/store/useBookmarkStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useClickOutside } from "@/hooks/useClickOutside";
import { useTrimmedImage } from "@/hooks/useTrimmedImage";

const GREEN = "#1f9d3f";
const BLUE = "#1d5ee0";
const RED = "#d71920";
const FONT = "'Nunito', 'Segoe UI', Tahoma, sans-serif";

export const TOPBAR_HEIGHT = { mobile: 60, desktop: 68 };

export default function TopBar() {
  const config = getBookConfig();
  const currentPage = useBookStore((s) => s.currentPage);
  const setPage = useBookStore((s) => s.setPage);

  const publisherName1 = config.publisherName1 || "Saar";
  const publisherName2 = config.publisherName2 || "ENGLISH";
  const publisherSlogan = config.publisherSlogan || "Saar Publisher That Cares";
  const logoSrc = useTrimmedImage(`${import.meta.env.BASE_URL}img/logo-icon.png`);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const sideWidth = useEqualSideWidth(leftRef, rightRef);

  return (
    <header
      id="topbar"
      className="fixed top-0 left-0 right-0 z-50 no-print h-[60px] sm:h-[68px]"
      style={{ fontFamily: FONT }}
    >
      {/* Pill bar */}
      <div className="absolute inset-x-1.5 sm:inset-x-3 top-1 bottom-1.5 rounded-full bg-white shadow-[0_8px_24px_-10px_rgba(29,94,224,0.35)]">
        {/* Coloured bottom edges that follow the rounded ends */}
        <div className="pointer-events-none absolute inset-y-0 left-0 right-1/2 rounded-l-full border-b-[3px] border-l-[3px] border-l-transparent" style={{ borderBottomColor: GREEN }} />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 right-0 rounded-r-full border-b-[3px] border-r-[3px] border-r-transparent" style={{ borderBottomColor: BLUE }} />

        {/*
          3-column grid: [logo] [title] [buttons].
          Side columns never shrink below their content (logo / profile are
          untouched) and share the same minimum width, so the title stays
          centred. The title column only takes the space left between them.
        */}
        <div
          className="relative z-10 grid h-full items-center px-2 sm:px-3"
          style={{
            gridTemplateColumns: `minmax(${sideWidth}px, 1fr) minmax(0, max-content) minmax(${sideWidth}px, 1fr)`,
            gridTemplateRows: "100%", // definite row height → swooshes match the bar exactly
          }}
        >
          {/* Left: client logo + publisher branding */}
          <div ref={leftRef} className="flex w-max items-center gap-2 sm:gap-3 justify-self-start">
            <img
              src={logoSrc}
              alt="Logo"
              className="h-9 sm:h-10 w-auto max-w-[120px] shrink-0 object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="hidden lg:flex flex-col leading-none border-l border-gray-200 pl-3">
              <span className="text-[19px] font-extrabold tracking-tight whitespace-nowrap">
                <span style={{ color: GREEN }}>{publisherName1}</span>
                <span style={{ color: BLUE }}>{publisherName2}</span>
              </span>
              <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-gray-600 whitespace-nowrap">
                {publisherSlogan}
              </span>
            </div>
          </div>

          <CenterTitle title={config.subject} layoutKey={sideWidth} />

          {/* Right: counters + profile */}
          <div ref={rightRef} className="flex w-max items-center gap-1.5 sm:gap-3 justify-self-end">
            <BookmarkDropdown currentPage={currentPage} setPage={setPage} />
            <HighlightsDropdown setPage={setPage} />
            <div className="hidden sm:block mx-1 h-8 w-px bg-gray-200" />
            <button
              className="hidden sm:flex items-center rounded-full transition-transform active:scale-95"
              title="Profile"
            >
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md"
                style={{ background: BLUE }}
              >
                <User size={20} fill="currentColor" strokeWidth={1.5} />
              </span>
            </button>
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
// [green swoosh] [ title ] [blue swoosh] — the swooshes are fixed-size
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
      const maxFont = isSmall ? 22 : 34;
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
      {/* green swoosh + left shoulder of the tab */}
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

      {/* blue swoosh + right shoulder of the tab */}
      <svg viewBox="0 0 72 60" preserveAspectRatio="none" className="h-full w-6 sm:w-10 lg:w-[72px] shrink-0 -scale-x-100" aria-hidden>
        <defs>
          <linearGradient id="tb-shoulder" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6f6" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <path d="M0 60 C34 60 50 34 64 8 L72 0 L72 60 Z" fill="url(#tb-shoulder)" />
        <path className="hidden sm:block" d="M0 57 C24 57 42 30 64 3 C52 34 36 60 0 60 Z" fill={BLUE} />
      </svg>
    </div>
  );
}

// ── Bookmark Dropdown (add / remove current page + list) ────────────
function BookmarkDropdown({
  currentPage,
  setPage,
}: {
  currentPage: number;
  setPage: (p: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const bookmarks = useBookmarkStore((s) => s.bookmarks);
  const toggle = useBookmarkStore((s) => s.toggleBookmark);
  const isBooked = bookmarks.includes(currentPage);

  useClickOutside(ref, () => setOpen(false), open);

  return (
    <div ref={ref} className="relative">
      <button
        id="app-list-bookmark"
        onClick={() => setOpen(!open)}
        className={COUNTER_BTN}
        title={isBooked ? `Page ${currentPage} is bookmarked` : "Bookmarks"}
      >
        <Bookmark
          size={20}
          strokeWidth={1.8}
          className="sm:w-[22px] sm:h-[22px]"
          fill={isBooked ? RED : "none"}
          style={isBooked ? { color: RED } : undefined}
        />
        <CountBadge count={bookmarks.length} id="total-bookmarks" color={RED} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden z-60"
          >
            {/* Add / remove the page being read */}
            <div className="p-2 border-b border-gray-100">
              <button
                id="takeBookmark"
                onClick={() => toggle(currentPage)}
                className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  isBooked
                    ? "bg-red-50 text-red-600 hover:bg-red-100"
                    : "text-white hover:opacity-90"
                }`}
                style={isBooked ? undefined : { background: RED }}
              >
                {isBooked ? <BookmarkCheck size={16} /> : <BookmarkPlus size={16} />}
                {isBooked ? `Remove page ${currentPage}` : `Bookmark page ${currentPage}`}
              </button>
            </div>

            <div className="px-4 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-gray-400">
              Saved bookmarks
            </div>
            <div className="max-h-64 overflow-y-auto pb-1">
              {bookmarks.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  <Bookmark size={26} className="mx-auto mb-2 text-gray-300" />
                  No bookmarks yet.
                </div>
              ) : (
                <ul>
                  {bookmarks.map((page) => (
                    <li key={page} className="group flex items-center hover:bg-gray-50">
                      <button
                        onClick={() => {
                          setPage(page);
                          setOpen(false);
                        }}
                        className={`flex flex-1 items-center gap-2.5 px-4 py-2 text-left text-sm ${
                          page === currentPage ? "font-semibold text-red-600" : "font-medium text-gray-800"
                        }`}
                      >
                        <ChevronRight size={14} className="shrink-0" style={{ color: RED }} />
                        Page {page}
                      </button>
                      <button
                        onClick={() => toggle(page)}
                        className="mr-2 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                        title={`Remove page ${page}`}
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Highlights Dropdown ──────────────────────────────────────────────
function HighlightsDropdown({ setPage }: { setPage: (p: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const canvasData = useDrawingStore((s) => s.canvasData);
  const highlightedPages = Object.keys(canvasData)
    .map(Number)
    .sort((a, b) => a - b);

  useClickOutside(ref, () => setOpen(false), open);

  return (
    <div ref={ref} className="relative">
      <button
        id="app-list-highlights"
        onClick={() => setOpen(!open)}
        className={COUNTER_BTN}
        title="Highlights"
      >
        <Pencil size={20} strokeWidth={1.8} className="sm:w-[22px] sm:h-[22px]" />
        <CountBadge count={highlightedPages.length} id="total-highlights" color={BLUE} />
      </button>

      <AnimatePresence>
        {open && (
          <DropdownPanel title="Highlights" emptyText="No Highlights Yet." isCompact={highlightedPages.length > 4}>
            {highlightedPages.map((page) => (
              <DropdownItem
                key={page}
                label={`Page ${page}`}
                isCompact={highlightedPages.length > 4}
                onClick={() => {
                  setPage(page);
                  setOpen(false);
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
  "relative flex h-8 w-8 sm:h-11 sm:w-11 items-center justify-center rounded-lg sm:rounded-xl bg-[#e8effd] text-slate-700 shadow-sm transition-all duration-200 hover:bg-[#dbe6fc] hover:-translate-y-0.5 active:scale-95";

function CountBadge({ count, id, color }: { count: number; id: string; color: string }) {
  return (
    <span
      id={id}
      className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 sm:h-[22px] sm:min-w-[22px] items-center justify-center rounded-full border-2 border-white px-1 text-[11px] sm:text-[12px] font-bold text-white tabular-nums shadow"
      style={{ background: color }}
    >
      {count}
    </span>
  );
}

function DropdownPanel({
  title,
  emptyText,
  children,
  isCompact,
}: {
  title: string;
  emptyText: string;
  children: React.ReactNode;
  isCompact?: boolean;
}) {
  const hasChildren = Array.isArray(children)
    ? children.length > 0
    : !!children;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.96 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-full mt-2 w-48 sm:w-56 rounded-md border border-gray-200 bg-white shadow-xl overflow-hidden z-60"
    >
      <div
        className="px-4 py-2"
        style={{ background: "var(--theme-color-contrast)" }}
      >
        <h4 className="text-sm font-semibold text-white">{title}</h4>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {hasChildren ? (
          <ul className={isCompact ? "grid grid-cols-2 gap-1.5 p-2" : "py-1"}>{children}</ul>
        ) : (
          <div className="px-4 py-8 text-center">
            <div className="flex justify-center mb-2">
              <Pencil size={28} className="text-gray-300" />
            </div>
            <span className="text-sm text-gray-400">{emptyText}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function DropdownItem({
  label,
  subtitle,
  onClick,
  isCompact,
}: {
  label: string;
  subtitle?: string | false;
  onClick: () => void;
  isCompact?: boolean;
}) {
  if (isCompact) {
    return (
      <li>
        <button
          onClick={onClick}
          className="flex w-full items-center justify-center rounded bg-gray-50 px-2 py-1.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-[var(--theme-color-soft)] hover:text-[var(--theme-color)] border border-gray-100 shadow-sm"
        >
          {label}
        </button>
      </li>
    );
  }

  return (
    <li>
      <button
        onClick={onClick}
        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors hover:bg-gray-50 active:bg-gray-100"
      >
        <ChevronRight size={14} className="shrink-0 text-[var(--theme-color)]" />
        <div className="min-w-0 flex-1">
          <div className="font-medium text-gray-800">{label}</div>
          {subtitle && (
            <div className="truncate text-xs text-gray-400 mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      </button>
    </li>
  );
}
