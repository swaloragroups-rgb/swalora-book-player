// PagePreviewModal — one page, large and scrollable, with a button that reads it aloud
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { FileText, Loader2, Pause, Play, Square, Volume2, X } from "lucide-react";
import { useUIStore } from "@/store/useUIStore";
import { usePageReader } from "@/hooks/usePageReader";
import { useResponsive } from "@/hooks/useResponsive";
import { getPageImagePath } from "@/utils/pageCalculations";
import { PAGE_ASPECT_RATIO } from "@/utils/constants";
import PopupWindow, { HEADER_BTN } from "./PopupWindow";

export default function PagePreviewModal({ pageNum, onClose }: { pageNum: number; onClose: () => void }) {
  const reader = usePageReader(pageNum, true);
  const { status } = reader;
  const wordRef = useRef<HTMLDivElement>(null);
  const word = reader.activeWordId === null ? undefined : reader.words[reader.activeWordId];

  // Keep the sentence being read on screen.
  useEffect(() => {
    void wordRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [reader.sentenceWordIds]);

  const { isMobile, isLandscape } = useResponsive();
  const isUpright = isMobile && !isLandscape;
  const button = isUpright
    ? "flex h-12 min-w-12 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white"
    : HEADER_BTN;
  const read = () => {
    useUIStore.getState().set({ openItem: null }); // not two voices at once
    void reader.play();
  };
  /** The label shows on upright phones, where the buttons are at the bottom, near the thumb. */
  const control = (label: string, icon: ReactNode, onClick: () => void, short: string) => (
    <button type="button" onClick={onClick} className={button} title={label} aria-label={label}>{icon}{isUpright && short}</button>
  );
  const actions = reader.checking ? (
    <span className={button} title="Looking for text to read"><Loader2 size={20} className="animate-spin" /></span>
  ) : reader.available && (
    <>
      {status === "loading" && <span className={button} title="Scanning the page"><Loader2 size={20} className="animate-spin" /></span>}
      {(status === "idle" || status === "error") && control("Read page aloud", <Volume2 size={22} />, read, "Read aloud")}
      {status === "speaking" && control("Pause reading", <Pause size={20} />, reader.pause, "Pause")}
      {status === "paused" && control("Resume reading", <Play size={20} />, reader.resume, "Resume")}
      {(status === "speaking" || status === "paused" || status === "loading") && control("Stop reading", <Square size={18} />, reader.stop, "Stop")}
    </>
  );

  return (
    <PopupWindow title={`Page ${pageNum}`} Icon={FileText} size={{ width: 820, height: 900 }} phoneHeight={`calc(94vw / ${PAGE_ASPECT_RATIO} + 7.25rem)`} onClose={onClose} actions={isUpright ? null : actions}>
      <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {status === "error" && <p role="alert" className="sticky top-0 z-10 bg-red-50 px-4 py-2 text-sm font-medium text-red-800">{reader.error}</p>}
        <div className="relative mx-auto w-full max-w-[1305px]">
          <img src={getPageImagePath(pageNum)} alt={`Page ${pageNum}`} className="block w-full" draggable={false} />
          {/* Teal, because the book itself prints glossary words on yellow. */}
          {word && (
            <div
              ref={wordRef}
              data-reading-word
              className="pointer-events-none absolute rounded-sm bg-[#7fe3df] mix-blend-multiply"
              style={{ left: `${word[1] - 0.3}%`, top: `${word[2] - 0.25}%`, width: `${word[3] + 0.6}%`, height: `${word[4] + 0.5}%` }}
            />
          )}
        </div>
      </div>
      {isUpright && (
        <div className="flex shrink-0 items-center justify-center gap-2 px-3 py-2" style={{ background: "var(--theme-color-contrast)" }}>
          {actions}
          <button type="button" onClick={onClose} className={button}><X size={20} /> Close</button>
        </div>
      )}
      </div>
    </PopupWindow>
  );
}
