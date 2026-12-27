// ============================================
// PopupWindow — frame for activities, videos and the enlarged page
// ============================================
// Closes with X, Escape or the browser's back button. A window over the book on
// larger screens, with a button for full screen; the whole screen on phones,
// except a video on an upright phone, which is as wide as the phone.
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
  onClose: () => void;
  /** More buttons in the header. */
  actions?: ReactNode;
  children: ReactNode;
}

export const HEADER_BTN = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/20";

export default function PopupWindow({ title, Icon, color, size, isVideo = false, onClose, actions, children }: PopupWindowProps) {
  const { isMobile, isLandscape } = useResponsive();
  const [isLarge, setIsLarge] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const wideVideo = isMobile && isVideo && !isLandscape;
  const full = isMobile ? !wideVideo : isLarge;
  /** Phone held sideways: the video takes the whole screen, with the header over it. */
  const overlay = isMobile && isVideo && isLandscape;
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
    : wideVideo
      ? "w-full"
      : "max-h-[94dvh] max-w-[94vw] rounded-xl";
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
        style={full || wideVideo ? undefined : { width: `${size.width / 16}rem`, height: `calc(${size.height / 16}rem + 3.25rem)` }}
      >
        <header
          className={`flex shrink-0 items-center gap-3 pl-3 pr-1 text-white ${overlay ? "absolute inset-x-0 top-0 z-10 bg-linear-to-b from-black/70 to-transparent pl-[calc(var(--safe-l)+12px)] pr-[calc(var(--safe-r)+4px)]" : ""}`}
          style={{
            background: overlay ? undefined : "var(--theme-color-contrast)",
            height: `calc(${isMobile && isLandscape ? 2.875 : 3.25}rem + ${full ? "var(--safe-t)" : "0px"})`,
            paddingTop: full ? "var(--safe-t)" : undefined,
          }}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white" style={{ background: color ?? "var(--theme-color)" }}>
            <Icon size={18} />
          </span>
          <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h2>
          {actions}
          {!isMobile && (
            <button type="button" onClick={() => setIsLarge(!isLarge)} className={HEADER_BTN} title={isLarge ? "Smaller" : "Full screen"} aria-label={isLarge ? "Smaller" : "Full screen"}>
              {isLarge ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
            </button>
          )}
          <button type="button" onClick={onClose} className={HEADER_BTN} title="Close" aria-label="Close">
            <X size={22} />
          </button>
        </header>
        <div className={`relative min-h-0 ${wideVideo ? "aspect-video w-full" : "flex-1"}`}>{children}</div>
      </div>
    </div>
  );
}
