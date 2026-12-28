// ============================================
// PopupWindow — frame for activities, videos and the enlarged page
// ============================================
// Closes with X, Escape, a click beside it or the browser's back button. On every
// device a window over the book, with a button for full screen.
// ============================================
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Maximize2, Minimize2, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useBackToClose } from "@/hooks/useBackToClose";
import { useResponsive } from "@/hooks/useResponsive";

interface PopupWindowProps {
  title: string;
  Icon: LucideIcon;
  color?: string;
  /** Size when not full screen. */
  size: { width: number; height: number };
  isVideo?: boolean;
  /** Height on an upright phone, when the content does not need all of it. */
  phoneHeight?: string;
  onClose: () => void;
  /** More buttons in the header. */
  actions?: ReactNode;
  children: ReactNode;
}

export const HEADER_BTN = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/20";

export default function PopupWindow({ title, Icon, color, size, isVideo = false, phoneHeight, onClose, actions, children }: PopupWindowProps) {
  const { isMobile, isLandscape } = useResponsive();
  const [isLarge, setIsLarge] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const full = isLarge;
  /** Video on the whole screen of a phone: the header lies over it. */
  const overlay = isMobile && isVideo && full;
  const header = `${isMobile && isLandscape ? 2.875 : 3.25}rem`;
  const box = !isMobile
    ? { width: `${size.width / 16}rem`, height: `calc(${size.height / 16}rem + ${header})` }
    : isVideo
      ? { width: `min(94vw, calc((94dvh - ${header}) * 16 / 9))` } // the video gives the height
      : { width: isLandscape ? "86vw" : "94vw", height: isLandscape ? "94dvh" : (phoneHeight ?? "86dvh") };
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useBackToClose(true, onClose);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const shape = full
    ? "h-full w-full pb-[var(--safe-b)] pl-[var(--safe-l)] pr-[var(--safe-r)]"
    : `${isMobile && !isLandscape ? "max-h-[86dvh]" : "max-h-[94dvh]"} max-w-[94vw] rounded-xl`;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col overflow-hidden shadow-2xl outline-none ${overlay ? "bg-black" : "bg-white"} ${shape}`}
        style={full ? undefined : box}
      >
        <header
          className={`flex shrink-0 items-center gap-3 pl-3 pr-1 text-white ${overlay ? "absolute inset-x-0 top-0 z-10 bg-linear-to-b from-black/70 to-transparent pl-[calc(var(--safe-l)+12px)] pr-[calc(var(--safe-r)+4px)]" : ""}`}
          style={{
            background: overlay ? undefined : "var(--theme-color-contrast)",
            height: `calc(${header} + ${full ? "var(--safe-t)" : "0px"})`,
            paddingTop: full ? "var(--safe-t)" : undefined,
          }}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white" style={{ background: color ?? "var(--theme-color)" }}>
            <Icon size={18} />
          </span>
          <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h2>
          {actions}
          <button type="button" onClick={() => setIsLarge(!isLarge)} className={HEADER_BTN} title={isLarge ? "Smaller" : "Full screen"} aria-label={isLarge ? "Smaller" : "Full screen"}>
            {isLarge ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
          </button>
          <button type="button" onClick={onClose} className={HEADER_BTN} title="Close" aria-label="Close">
            <X size={22} />
          </button>
        </header>
        <div className={`relative min-h-0 ${isMobile && isVideo && !full ? "aspect-video w-full" : "flex-1"}`}>{children}</div>
      </div>
    </div>
  );
}
