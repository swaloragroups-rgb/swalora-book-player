// ============================================
// PagePreviewModal — Light-themed page preview popup
// ============================================
// Opens a full-size page preview in a light modal.
// White background with brand-colored header bar.
// Scrollable content for zoomed-in viewing.
// Close on X button, backdrop click, or Escape key.
// ============================================

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Maximize2, Minimize2, Pause, Play, Square, Volume2, X } from "lucide-react";
import { getPageImagePath } from "@/utils/pageCalculations";
import { usePageReader } from "@/hooks/usePageReader";

const headerBtn =
  "flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-all hover:bg-white/40 hover:scale-110 active:scale-95 disabled:cursor-wait disabled:hover:scale-100";

interface PagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  pageNum: number;
}

export default function PagePreviewModal({
  isOpen,
  onClose,
  pageNum,
}: PagePreviewModalProps) {
  const src = getPageImagePath(pageNum);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const reader = usePageReader(pageNum, isOpen);
  const stopReading = reader.stop;
  const activeWordRef = useRef<HTMLDivElement>(null);
  const activeWord = reader.activeWordId === null ? undefined : reader.words[reader.activeWordId];

  // Keep the word being read visible while the page scrolls.
  useEffect(() => {
    activeWordRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [reader.sentenceWordIds]);

  // The parent passes a new onClose on every render. Keep it in a ref so a
  // re-render doesn't re-run the effect below (that would stop the reading and
  // miss the Escape press that caused it).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
      setIsFullscreen(false);
      stopReading();
    };
  }, [isOpen, stopReading]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-9999 flex items-center justify-center bg-black/40"
          onClick={onClose}
        >
          {/* Modal card */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 30 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className={`relative flex flex-col overflow-hidden shadow-2xl ${
              isFullscreen ? "h-screen w-screen rounded-none" : "w-full rounded-none sm:w-auto sm:rounded-xl"
            }`}
            style={{
              width: isFullscreen ? "100vw" : "min(96vw, 820px)",
              height: isFullscreen ? "100vh" : undefined,
              maxHeight: isFullscreen ? "100vh" : "93vh",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header bar (brand color) */}
            <div className="flex items-center justify-between bg-[#0abab5] px-3 sm:px-4 py-2 shrink-0">
              <span className="text-white font-semibold text-xs sm:text-sm">
                Page {pageNum}
              </span>

              <div className="flex items-center gap-2">
                {reader.status === "error" && reader.error && (
                  <span className="hidden sm:inline text-white/90 text-xs mr-1">{reader.error}</span>
                )}
                {reader.checking && (
                  <span className={headerBtn} title="Looking for text to read…">
                    <Loader2 size={18} className="animate-spin" />
                  </span>
                )}
                {reader.available && (
                  <>
                    {(reader.status === "idle" || reader.status === "error") && (
                      <button onClick={reader.play} className={headerBtn} title="Read page aloud">
                        <Volume2 size={18} />
                      </button>
                    )}
                    {reader.status === "loading" && (
                      <button disabled className={headerBtn} title="Scanning page…">
                        <Loader2 size={18} className="animate-spin" />
                      </button>
                    )}
                    {reader.status === "speaking" && (
                      <button onClick={reader.pause} className={headerBtn} title="Pause reading">
                        <Pause size={18} />
                      </button>
                    )}
                    {reader.status === "paused" && (
                      <button onClick={reader.resume} className={headerBtn} title="Resume reading">
                        <Play size={18} />
                      </button>
                    )}
                    {(reader.status === "speaking" || reader.status === "paused" || reader.status === "loading") && (
                      <button onClick={reader.stop} className={headerBtn} title="Stop reading">
                        <Square size={16} />
                      </button>
                    )}
                  </>
                )}
                <button
                  onClick={() => setIsFullscreen((value) => !value)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-all hover:bg-white/40 hover:scale-110 active:scale-95"
                  title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                <button
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-all hover:bg-white/40 hover:scale-110 active:scale-95"
                  title="Close"
                >
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Scrollable page content */}
            <div
              className="flex-1 overflow-y-auto bg-white px-4 sm:px-10 lg:px-16"
              style={{ maxHeight: isFullscreen ? "calc(100vh - 48px)" : "calc(90vh - 48px)" }}
            >
              <div className="relative mx-auto w-fit max-w-full">
                <img
                  src={src}
                  alt={`Page ${pageNum} - Preview`}
                  className="block h-auto max-w-full w-auto object-contain select-none"
                  draggable={false}
                />

                {/* Read-aloud highlight: only the word being spoken. Teal, because
                    the book itself prints glossary words on yellow. */}
                {activeWord && (
                  <div
                    ref={activeWordRef}
                    aria-hidden
                    data-reading-word
                    className="pointer-events-none absolute rounded-sm bg-[#7fe3df] mix-blend-multiply"
                    style={{
                      left: `${activeWord[1] - 0.3}%`,
                      top: `${activeWord[2] - 0.25}%`,
                      width: `${activeWord[3] + 0.6}%`,
                      height: `${activeWord[4] + 0.5}%`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Bottom border accent */}
            <div className="h-1 bg-[#2988d1] shrink-0" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
