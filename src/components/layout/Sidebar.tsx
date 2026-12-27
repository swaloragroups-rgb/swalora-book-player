// ============================================
// Sidebar — contents, media and activities of the book
// ============================================
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, X } from "lucide-react";
import { getTocData } from "@/config/toc.config";
import { getAllPages } from "@/config/pages.config";
import { useBookStore } from "@/store/useBookStore";
import { useBookmarkStore } from "@/store/useBookmarkStore";
import { useResponsive } from "@/hooks/useResponsive";
import { useUIStore, type SidebarTab } from "@/store/useUIStore";
import { useBackToClose } from "@/hooks/useBackToClose";
import { getItemKind } from "@/components/page/itemKinds";
import type { InteractiveItem, TOCEntry } from "@/types/book.types";

const TABS: { id: SidebarTab; label: string }[] = [
  { id: "contents", label: "Contents" },
  { id: "media", label: "Media" },
  { id: "activities", label: "Interactivity" },
];
const ROW = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-100";

/** The chapter a page belongs to. */
function chapterIndex(toc: TOCEntry[], page: number): number {
  let index = -1;
  toc.forEach((entry, i) => {
    if (!entry.isUnitHeader && entry.page <= page && (index < 0 || entry.page >= toc[index]!.page)) index = i;
  });
  return index;
}

export default function Sidebar() {
  const { isSidebarOpen, sidebarTab, openSidebar, closeSidebar } = useUIStore();
  const { isMobile, isLandscape } = useResponsive();
  useBackToClose(isSidebarOpen, closeSidebar);
  return (
    <AnimatePresence>
      {isSidebarOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-60 bg-slate-950/40"
            onClick={closeSidebar}
          />
          <motion.nav
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className={`fixed inset-y-0 left-0 z-70 flex flex-col bg-white pb-[var(--safe-b)] pl-[var(--safe-l)] pt-[var(--safe-t)] shadow-2xl ${!isMobile ? "w-96" : isLandscape ? "w-1/2 min-w-[300px]" : "w-full pr-[var(--safe-r)]"}`}
            aria-label="Contents, media and interactivity"
          >
            <div className="flex items-center border-b border-slate-200 pl-2 pr-1">
              <div role="tablist" className="flex flex-1">
                {TABS.map(({ id, label }) => (
                  <button key={id} type="button" role="tab" aria-selected={sidebarTab === id} onClick={() => openSidebar(id)}
                    className={`h-14 border-b-[3px] px-2.5 text-sm font-semibold ${sidebarTab === id ? "border-brand-500 text-brand-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={closeSidebar} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {sidebarTab === "contents" && <Contents />}
              {sidebarTab === "media" && <ItemList show={isMedia} empty="This book has no videos or audio yet." />}
              {sidebarTab === "activities" && <ItemList show={isActivity} empty="This book has no activities yet." />}
            </div>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
}

function useGoTo() {
  const setPage = useBookStore((s) => s.setPage);
  const closeSidebar = useUIStore((s) => s.closeSidebar);
  return (page: number) => {
    setPage(page);
    closeSidebar();
  };
}

function Contents() {
  const [list, setList] = useState<"chapters" | "bookmarks">("chapters");
  const count = useBookmarkStore((s) => s.bookmarks.length);
  return (
    <>
      <div role="tablist" className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1">
        {(["chapters", "bookmarks"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={list === id} onClick={() => setList(id)}
            className={`h-11 flex-1 rounded-md text-sm font-semibold ${list === id ? "bg-white text-brand-700 shadow-sm" : "text-slate-600"}`}>
            {id === "chapters" ? "Chapters" : `Bookmarks (${count})`}
          </button>
        ))}
      </div>
      {list === "chapters" ? <Chapters /> : <Bookmarks />}
    </>
  );
}

function Bookmarks() {
  const goTo = useGoTo();
  const { bookmarks, toggleBookmark } = useBookmarkStore();
  const { toc } = getTocData();
  if (!bookmarks.length) return <Empty>No bookmarks yet. Tap the bookmark icon at the top to save a page.</Empty>;
  return (
    <ul>
      {bookmarks.map((page) => (
        <li key={page} className="flex items-center">
          <button type="button" onClick={() => goTo(page)} className={`${ROW} min-w-0 flex-1`}>
            <Bookmark size={18} fill="currentColor" className="shrink-0 text-[var(--theme-bgcolor-strong)]" />
            <span className="shrink-0 font-semibold">Page {page}</span>
            <span className="truncate text-slate-600">{toc[chapterIndex(toc, page)]?.title}</span>
          </button>
          <button type="button" onClick={() => toggleBookmark([page])} aria-label={`Remove bookmark on page ${page}`} title="Remove" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700"><X size={18} /></button>
        </li>
      ))}
    </ul>
  );
}

function Chapters() {
  const goTo = useGoTo();
  const currentPage = useBookStore((s) => s.currentPage);
  const { toc } = getTocData();
  const current = chapterIndex(toc, currentPage);
  const activeRef = useRef<HTMLButtonElement>(null);
  // Braces: newer browsers return a promise here, which React would call as a clean-up.
  useEffect(() => {
    void activeRef.current?.scrollIntoView({ block: "nearest" });
  }, []);
  if (!toc.length) return <Empty>This book has no list of chapters.</Empty>;
  return (
    <ul>
      {toc.map((entry, i) => (
        <li key={i}>
          <button ref={i === current ? activeRef : undefined} type="button" aria-current={i === current || undefined} onClick={() => goTo(entry.page)}
            className={`${ROW} ${i === current ? "bg-brand-100 font-semibold text-brand-700" : ""} ${entry.isUnitHeader ? "mt-2 font-bold" : ""}`}>
            <span className="flex-1">{entry.title}</span>
            <span className="tabular-nums text-slate-600">{entry.page}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const isActivity = (item: InteractiveItem) => item.type === "iframe";
const isMedia = (item: InteractiveItem) => !isActivity(item);

/** Items of the book, by chapter. */
function ItemList({ show, empty }: { show: (item: InteractiveItem) => boolean; empty: string }) {
  const goTo = useGoTo();
  const setUI = useUIStore((s) => s.set);
  const { toc } = getTocData();
  const groups = useMemo(() => {
    const byChapter = new Map<string, { page: number; item: InteractiveItem }[]>();
    for (const [page, data] of Object.entries(getAllPages())) {
      const items = data.items.filter(show);
      if (!items.length) continue;
      const chapter = toc[chapterIndex(toc, Number(page))]?.title ?? "Start of the book";
      const list = byChapter.get(chapter) ?? [];
      list.push(...items.map((item) => ({ page: Number(page), item })));
      byChapter.set(chapter, list);
    }
    return [...byChapter];
  }, [toc, show]);

  if (!groups.length) return <Empty>{empty}</Empty>;
  return groups.map(([chapter, list]) => (
    <section key={chapter} className="mb-3">
      <h3 className="px-3 py-2 text-sm font-bold text-slate-900">{chapter}</h3>
      <ul>
        {list.map(({ page, item }, i) => {
          const { Icon, color } = getItemKind(item);
          return (
            <li key={i}>
              <button type="button" className={ROW} onClick={() => {
                goTo(page);
                // After the page has changed, which closes the old item.
                window.setTimeout(() => setUI({ openItem: { item } }), 50);
              }}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white" style={{ background: color }}><Icon size={16} /></span>
                <span className="flex-1">{item.title}</span>
                <span className="shrink-0 tabular-nums text-slate-600">p. {page}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-3 py-6 text-center text-sm text-slate-600">{children}</p>;
}
