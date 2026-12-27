// ============================================
// ZoomArea — single page: swipe to turn, pinch or double-tap to zoom
// ============================================
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";

interface ZoomAreaProps {
  /** Another page: back to normal size. */
  pageKey: number;
  /** False while drawing, so a stroke is never a swipe. */
  gestures: boolean;
  onNext: () => void;
  onPrev: () => void;
  children: (scale: number) => ReactNode;
}

interface View { scale: number; x: number; y: number }
const NORMAL: View = { scale: 1, x: 0, y: 0 };
const MAX = 4;

export default function ZoomArea({ pageKey, gestures, onNext, onPrev, children }: ZoomAreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(NORMAL);
  const [moving, setMoving] = useState(false);
  const viewRef = useRef(view);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x: number; y: number; dist: number; from: View; pinched: boolean } | null>(null);
  const lastTap = useRef({ time: 0, x: 0, y: 0 });
  const movedRef = useRef(false);

  const show = (next: View) => {
    const el = ref.current!;
    const scale = Math.min(MAX, Math.max(1, next.scale));
    // The page always covers its place.
    const limitX = (el.clientWidth * (scale - 1)) / 2;
    const limitY = (el.clientHeight * (scale - 1)) / 2;
    viewRef.current = {
      scale,
      x: Math.min(limitX, Math.max(-limitX, next.x)),
      y: Math.min(limitY, Math.max(-limitY, next.y)),
    };
    setView(viewRef.current);
  };

  useEffect(() => {
    viewRef.current = NORMAL;
    setView(NORMAL);
  }, [pageKey]);

  /** Zoom so that the spot under (x, y) stays there. */
  const zoomAt = (clientX: number, clientY: number, from: View, scale: number, dx = 0, dy = 0) => {
    const box = ref.current!.getBoundingClientRect();
    const px = clientX - (box.left + box.width / 2);
    const py = clientY - (box.top + box.height / 2);
    const s = Math.min(MAX, Math.max(1, scale));
    const k = s / from.scale;
    show({ scale: s, x: px - (px - from.x) * k + dx, y: py - (py - from.y) * k + dy });
  };

  useEffect(() => {
    const el = ref.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return; // also what a trackpad pinch sends
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, viewRef.current, viewRef.current.scale * Math.exp(-e.deltaY / 300));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const summary = () => {
    const [a, b] = [...fingers.current.values()];
    return b
      ? { x: (a!.x + b.x) / 2, y: (a!.y + b.y) / 2, dist: Math.hypot(a!.x - b.x, a!.y - b.y) }
      : { x: a!.x, y: a!.y, dist: 0 };
  };

  const onDown = (e: PointerEvent) => {
    if (!gestures) return;
    if (e.isPrimary) {
      fingers.current.clear();
    }
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = { ...summary(), from: viewRef.current, pinched: fingers.current.size > 1 || !!gesture.current?.pinched };
    setMoving(true);
  };
  const onMove = (e: PointerEvent) => {
    const g = gesture.current;
    if (!g || !fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = summary();
    const dx = now.x - g.x;
    const dy = now.y - g.y;
    if (Math.hypot(dx, dy) > 8 || g.pinched) movedRef.current = true;
    if (g.dist) zoomAt(g.x, g.y, g.from, (g.from.scale * now.dist) / g.dist, dx, dy);
    else if (g.from.scale > 1) show({ ...g.from, x: g.from.x + dx, y: g.from.y + dy });
  };
  const onUp = (e: PointerEvent) => {
    const g = gesture.current;
    if (!g || !fingers.current.delete(e.pointerId)) return;
    if (fingers.current.size) {
      gesture.current = { ...summary(), from: viewRef.current, pinched: true };
      return;
    }
    gesture.current = null;
    setMoving(false);
    if (g.pinched || e.type === "pointercancel") return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (viewRef.current.scale === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) onNext();
      else onPrev();
      return;
    }
    if (Math.hypot(dx, dy) > 10 || e.pointerType === "mouse") return;
    const last = lastTap.current;
    if (e.timeStamp - last.time < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40) {
      lastTap.current = { time: 0, x: 0, y: 0 };
      if (viewRef.current.scale > 1) show(NORMAL);
      else zoomAt(e.clientX, e.clientY, NORMAL, 2.4);
    } else {
      lastTap.current = { time: e.timeStamp, x: e.clientX, y: e.clientY };
    }
  };

  return (
    <div
      ref={ref}
      className="h-full w-full overflow-hidden"
      style={{ touchAction: "none" }}
      // In the capture phase, because the icons keep the event to themselves.
      onPointerDownCapture={() => (movedRef.current = false)}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={(e) => {
        if (movedRef.current) e.stopPropagation(); // the end of a swipe is not a click
        movedRef.current = false;
      }}
      data-zoom={view.scale.toFixed(2)}
    >
      <div
        className="h-full w-full"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transition: moving ? "none" : "transform 0.2s ease-out",
        }}
      >
        {children(view.scale)}
      </div>
    </div>
  );
}
