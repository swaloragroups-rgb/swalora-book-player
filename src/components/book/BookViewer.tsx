// ============================================
// BookViewer — the open book, at the size that fits
// ============================================
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useBookStore } from "@/store/useBookStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useUIStore } from "@/store/useUIStore";
import { useScanAhead } from "@/hooks/usePageReader";
import { useResponsive } from "@/hooks/useResponsive";
import { getPageImagePath, getVisiblePages } from "@/utils/pageCalculations";
import { PAGE_ASPECT_RATIO } from "@/utils/constants";
import { loadFlipSound, playFlipSound } from "@/utils/flipSound";
import PageView from "@/components/page/PageView";
import ActivityModal from "@/components/interactive/ActivityModal";
import AudioPlayer from "@/components/interactive/AudioPlayer";
import PagePreviewModal from "@/components/interactive/PagePreviewModal";
import VideoModal from "@/components/interactive/VideoModal";
import FlipBook from "./FlipBook";
import ZoomArea from "./ZoomArea";

// A single page turns around its left edge. Forward: the old page swings away
// over the new one. Back: the page swings in over the old one.
const TURN = {
  enter: (direction: number) => (direction > 0 ? { rotateY: 0, zIndex: 0 } : { rotateY: -90, zIndex: 2 }),
  center: { rotateY: 0, opacity: 1, zIndex: 1 },
  exit: (direction: number) => (direction > 0 ? { rotateY: -90, zIndex: 3 } : { opacity: 0.98, zIndex: 0 }),
};

export default function BookViewer() {
  const { currentPage, totalPages, viewMode, setPage, nextPage, prevPage, setViewMode } = useBookStore();
  const { isMobile, isLandscape } = useResponsive();
  useScanAhead(currentPage, totalPages);
  const isDrawing = useDrawingStore((s) => s.activeTool !== "none");
  const isPlacing = useNotesStore((s) => s.isPlacing);
  const isTeaching = useUIStore((s) => s.isTeaching);
  const { openItem, previewPage, isPageReady, set: setUI } = useUIStore();
  const isBusy = isDrawing || isPlacing || isTeaching;

  // ── Space for the book ─────────────────────────────────────────────
  const containerRef = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setSpace({ w: width, h: height });
    });
    observer.observe(containerRef.current!);
    return () => observer.disconnect();
  }, []);

  const { pageWidth, pageHeight } = useMemo(() => {
    // Phones use the full width; larger screens keep room for the arrows.
    const width = Math.max(0, isMobile ? space.w : space.w - 160) / (viewMode === "double" ? 2 : 1);
    const fitted = Math.floor(Math.min(width, space.h * PAGE_ASPECT_RATIO));
    return { pageWidth: fitted, pageHeight: Math.floor(fitted / PAGE_ASPECT_RATIO) };
  }, [space, viewMode, isMobile]);

  // A single page: get its neighbours ready. (FlipBook does so itself.)
  useEffect(() => {
    if (viewMode === "double" || !isPageReady) return;
    const timer = window.setTimeout(() => {
      for (const page of [currentPage + 1, currentPage - 1]) {
        if (page >= 1 && page <= totalPages) new Image().src = getPageImagePath(page);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [currentPage, totalPages, viewMode, isPageReady]);

  // One page on an upright screen, two on a wide one; again whenever it is turned.
  useEffect(() => setViewMode(isLandscape ? "double" : "single"), [isLandscape, setViewMode]);

  const lastPage = useRef(currentPage);
  const direction = useRef(1);
  if (currentPage !== lastPage.current) {
    direction.current = currentPage > lastPage.current ? 1 : -1;
    lastPage.current = currentPage;
  }

  // FlipBook plays the sound of its own turns.
  const soundPage = useRef(currentPage);
  useEffect(() => {
    if (soundPage.current === currentPage) return;
    soundPage.current = currentPage;
    if (viewMode === "single") playFlipSound(80);
  }, [currentPage, viewMode]);
  useEffect(() => {
    if (isPageReady) loadFlipSound();
  }, [isPageReady]);

  // Leaving a page closes its windows; sound goes on.
  useEffect(() => {
    if (useUIStore.getState().openItem?.item.type !== "audio") setUI({ openItem: null });
    useNotesStore.getState().closeNote();
  }, [currentPage, setUI]);

  const onPageClick = useCallback(
    (page: number) => {
      const ui = useUIStore.getState();
      if (useNotesStore.getState().activeNoteId) return useNotesStore.getState().closeNote();
      ui.set({ previewPage: page });
    },
    [],
  );

  // On touch screens two quick taps zoom, so wait a moment before one tap opens the page.
  const tapTimer = useRef(0);
  const onPageTap = (page: number, scale: number) => {
    window.clearTimeout(tapTimer.current);
    const isSecond = tapTimer.current !== 0;
    tapTimer.current = 0;
    if (isSecond || scale > 1) return;
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = 0;
      onPageClick(page);
    }, 330);
  };

  const visible = getVisiblePages(currentPage, viewMode, totalPages);
  // A page that lies alone is centred.
  const offset = viewMode === "double" && visible.length === 1 ? (currentPage === 1 ? "-25%" : "25%") : "0%";
  // On a phone they would be in the way of the pen.
  const showArrows = !isMobile || !isBusy;
  /** Width beside the book, on each side. */
  const gap = (space.w - pageWidth * (viewMode === "double" ? 2 : 1)) / 2;
  const closeItem = () => setUI({ openItem: null });

  return (
    <div id="book-viewport" className="relative flex flex-1 select-none items-center justify-center overflow-hidden">
      <div ref={containerRef} className="absolute inset-x-0 inset-y-1 md:inset-y-3" />

      {showArrows && <NavButton direction="prev" gap={gap} onClick={prevPage} disabled={currentPage <= 1} />}
      {pageWidth > 0 && (
        <div
          id="book-container"
          className="relative shrink-0 drop-shadow-xl"
          style={{
            transform: `translateX(${offset})`,
            transition: "transform 0.8s cubic-bezier(.65,0,.35,1)",
            width: pageWidth * (viewMode === "double" ? 2 : 1),
            height: pageHeight,
          }}
        >
          {viewMode === "double" ? (
            <FlipBook
              page={currentPage}
              totalPages={totalPages}
              pageWidth={pageWidth}
              pageHeight={pageHeight}
              disabled={isBusy}
              onPageChange={setPage}
              renderPage={(page) => (
                <PageView pageNum={page} width={pageWidth} onClick={isBusy ? undefined : () => onPageClick(page)} />
              )}
            />
          ) : (
            <ZoomArea pageKey={currentPage} gestures={!isBusy} onNext={nextPage} onPrev={prevPage}>
              {(scale) => (
                <AnimatePresence initial={false} custom={direction.current} mode="popLayout">
                  <motion.div
                    key={currentPage}
                    custom={direction.current}
                    variants={TURN}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.8, ease: [0.45, 0.05, 0.55, 0.95], zIndex: { duration: 0 } }}
                    style={{ transformOrigin: "0 50%", transformPerspective: pageWidth * 4, boxShadow: "0 0 18px rgba(15,23,42,.35)" }}
                    className="absolute inset-0"
                  >
                    <PageView
                      pageNum={currentPage}
                      width={pageWidth * scale}
                      onClick={isBusy ? undefined : () => (matchMedia("(pointer: coarse)").matches ? onPageTap(currentPage, scale) : onPageClick(currentPage))}
                    />
                  </motion.div>
                </AnimatePresence>
              )}
            </ZoomArea>
          )}
        </div>
      )}
      {showArrows && <NavButton direction="next" gap={gap} onClick={nextPage} disabled={visible[visible.length - 1]! >= totalPages} />}

      {openItem?.item.type === "video" && <VideoModal item={openItem.item} onClose={closeItem} />}
      {openItem?.item.type === "iframe" && <ActivityModal key={openItem.item.link} item={openItem.item} onClose={closeItem} />}
      {previewPage !== null && <PagePreviewModal pageNum={previewPage} onClose={() => setUI({ previewPage: null })} />}
      {openItem?.item.type === "audio" && (
        <AudioPlayer key={openItem.item.link} link={openItem.item.link} title={openItem.item.title} rect={openItem.rect} onClose={closeItem} />
      )}
    </div>
  );
}

function NavButton({ direction, gap, onClick, disabled }: { direction: "prev" | "next"; gap: number; onClick: () => void; disabled: boolean }) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  const { isMobile } = useResponsive();
  // Without room beside the book: in the bottom corners, clear of the icons on the page.
  const place = !isMobile ? "top-1/2 h-14 w-14 -translate-y-1/2" : gap >= 50 ? "top-1/2 h-11 w-11 -translate-y-1/2" : "bottom-1.5 h-11 w-11";
  // Close to the book, not at the edge of the screen.
  const inset = gap >= 50 ? Math.max(4, gap - (isMobile ? 44 : 56) - 12) : 4;
  const label = direction === "prev" ? "Previous page" : "Next page";
  return (
    <button
      id={`ebook-${direction}`}
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`absolute z-40 flex ${place} items-center justify-center rounded-full bg-white text-slate-700 shadow-md hover:text-brand-600 active:scale-95 disabled:pointer-events-none disabled:opacity-35`}
      style={direction === "prev" ? { left: inset } : { right: inset }}
    >
      <Icon size={isMobile ? 24 : 28} strokeWidth={2.4} />
    </button>
  );
}
