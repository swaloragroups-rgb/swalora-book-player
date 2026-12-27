import { useEffect, useLayoutEffect } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";

export interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
}

const MIN_WIDTH = 340;
const MIN_HEIGHT = 320;
const MARGIN = 8;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

/** Keeps the whole window on screen, shrinking it only when the screen is smaller. */
function fitToScreen({ left, top, width, height }: Frame): Frame {
  const w = Math.min(Math.max(width, MIN_WIDTH), window.innerWidth - MARGIN * 2);
  const h = Math.min(Math.max(height, MIN_HEIGHT), window.innerHeight - MARGIN * 2);
  return {
    width: w,
    height: h,
    left: clamp(left, MARGIN, window.innerWidth - w - MARGIN),
    top: clamp(top, MARGIN, window.innerHeight - h - MARGIN),
  };
}

/** First position: in the middle, large enough to teach with. */
export const initialFrame = (): Frame => {
  const width = Math.min(1180, window.innerWidth * 0.9);
  const height = Math.min(860, window.innerHeight * 0.92);
  return fitToScreen({ left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2, width, height });
};

/** Position and size of a window the user can drag and resize. */
export function useFloatingWindow(frame: Frame, setFrame: (frame: Frame) => void) {
  useEffect(() => {
    const refit = () => setFrame(fitToScreen(frame));
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [frame, setFrame]);

  const track = (kind: "move" | "resize") => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const { clientX, clientY, pointerId } = event;
    handle.setPointerCapture(pointerId);

    const onMove = (move: PointerEvent) => {
      const dx = move.clientX - clientX;
      const dy = move.clientY - clientY;
      setFrame(
        fitToScreen(
          kind === "move"
            ? { ...frame, left: frame.left + dx, top: frame.top + dy }
            : {
                ...frame,
                // Stop at the screen edge instead of pushing the window back.
                width: Math.min(frame.width + dx, window.innerWidth - frame.left - MARGIN),
                height: Math.min(frame.height + dy, window.innerHeight - frame.top - MARGIN),
              },
        ),
      );
    };
    const stop = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };

  return { onMoveStart: track("move"), onResizeStart: track("resize") };
}

/** Shifts an open popover so that it stays on screen wherever its window has been placed. */
export function useKeepOnScreen(ref: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!open || !element) return;
    const keep = () => {
      element.style.translate = "";
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const x = Math.max(MARGIN - left, Math.min(0, window.innerWidth - MARGIN - right));
      const y = Math.max(MARGIN - top, Math.min(0, window.innerHeight - MARGIN - bottom));
      element.style.translate = `${x}px ${y}px`;
    };
    keep();
    // Its height changes, for example when the list of colours grows.
    const observer = new ResizeObserver(keep);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, open]);
}
