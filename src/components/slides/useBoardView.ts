// ============================================
// useBoardView — size of the slide on screen; two fingers zoom and move it
// ============================================
// The canvas is never larger than its place, so a zoomed slide stays quick to draw.
// ============================================
import { useCallback, useEffect, useRef } from "react";
import type { Canvas } from "fabric";
import { BOARD_H, BOARD_W } from "./boardObjects";

const MAX_ZOOM = 4;

export function useBoardView(isMobile: boolean) {
  const refit = useRef(() => {});
  const mobileRef = useRef(isMobile);
  mobileRef.current = isMobile;
  useEffect(() => refit.current(), [isMobile]);

  return useCallback((canvas: Canvas, area: HTMLElement, onPinch: () => void) => {
    let fit = 1;

    const show = (zoom: number, x: number, y: number) => {
      const z = Math.min(fit * MAX_ZOOM, Math.max(fit, zoom));
      const width = Math.round(Math.min(area.clientWidth, BOARD_W * z));
      const height = Math.round(Math.min(area.clientHeight, BOARD_H * z));
      if (width !== canvas.width || height !== canvas.height) canvas.setDimensions({ width, height });
      canvas.setViewportTransform([
        z, 0, 0, z,
        Math.min(0, Math.max(width - BOARD_W * z, x)),
        Math.min(0, Math.max(height - BOARD_H * z, y)),
      ]);
    };

    const reset = () => {
      const edge = mobileRef.current ? 0 : 24;
      const w = area.clientWidth - edge;
      const h = area.clientHeight - edge;
      fit = Math.max(0.1, Math.min(w / BOARD_W, h / BOARD_H));
      // An upright phone starts on the left part of the slide, at a size one can write in.
      show(mobileRef.current && h > w ? h / BOARD_H : fit, 0, 0);
    };
    refit.current = reset;
    const observer = new ResizeObserver(reset);
    observer.observe(area);
    reset();

    let pinch: { dist: number; zoom: number; sceneX: number; sceneY: number } | null = null;
    const middle = (touches: TouchList) => {
      const [a, b] = [touches[0]!, touches[1]!];
      const box = canvas.upperCanvasEl.getBoundingClientRect();
      return {
        x: (a.clientX + b.clientX) / 2 - box.left,
        y: (a.clientY + b.clientY) / 2 - box.top,
        dist: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      };
    };
    // Heard before Fabric, which must see only the finger that draws.
    const onStart = (e: TouchEvent) => {
      if (e.touches.length < 2) return;
      e.stopPropagation();
      e.preventDefault();
      if (!pinch) onPinch();
      const { x, y, dist } = middle(e.touches);
      const [zoom, , , , left, top] = canvas.viewportTransform;
      pinch = { dist, zoom, sceneX: (x - left) / zoom, sceneY: (y - top) / zoom };
    };
    const onMove = (e: TouchEvent) => {
      if (!pinch) return;
      e.stopPropagation(); // also for the finger that stays down longest
      e.preventDefault();
      if (e.touches.length < 2) return;
      const { x, y, dist } = middle(e.touches);
      const zoom = Math.min(fit * MAX_ZOOM, Math.max(fit, (pinch.zoom * dist) / pinch.dist));
      show(zoom, x - pinch.sceneX * zoom, y - pinch.sceneY * zoom);
    };
    const onEnd = (e: TouchEvent) => {
      if (!e.touches.length) pinch = null;
    };
    area.addEventListener("touchstart", onStart, { capture: true, passive: false });
    window.addEventListener("touchmove", onMove, { capture: true, passive: false });
    window.addEventListener("touchend", onEnd, true);
    window.addEventListener("touchcancel", onEnd, true);
    return () => {
      observer.disconnect();
      area.removeEventListener("touchstart", onStart, true);
      window.removeEventListener("touchmove", onMove, true);
      window.removeEventListener("touchend", onEnd, true);
      window.removeEventListener("touchcancel", onEnd, true);
    };
  }, []);
}
