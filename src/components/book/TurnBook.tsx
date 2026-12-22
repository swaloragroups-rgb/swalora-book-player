// ============================================
// TurnBook — React wrapper around turn.js (double-page spread)
// ============================================
// turn.js moves page elements around the DOM while flipping, which would break
// React's reconciliation. So turn.js owns one plain host <div> per page, and
// React renders each page's content into its host through a portal.
//
// jQuery and turn.js are bundled from src/vendor (no CDN). Import order
// matters: turn.js is a classic plugin that expects a global jQuery.
// ============================================

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import "@/vendor/jquery-3.7.1.min.js";
import "@/vendor/turn.js";
import { getSpreadStart } from "@/utils/pageCalculations";

const $ = (window as any).jQuery;

/** Pages rendered on each side of the current one, so flips are instant. */
const PRELOAD_PAGES = 4;

interface TurnBookProps {
  /** Page to show (1-indexed); either page of a spread works. */
  page: number;
  totalPages: number;
  pageWidth: number;
  pageHeight: number;
  /** Turns off corner dragging. Changing `page` still flips the book. */
  disabled?: boolean;
  /** Called with the first page of the new spread when the reader flips it. */
  onPageChange: (page: number) => void;
  renderPage: (pageNum: number) => ReactNode;
}

export default function TurnBook({
  page,
  totalPages,
  pageWidth,
  pageHeight,
  disabled = false,
  onPageChange,
  renderPage,
}: TurnBookProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<any>(null);
  // Spread the book is showing, or is already flipping towards.
  const spreadRef = useRef(getSpreadStart(page));
  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  const [hosts] = useState(() =>
    Array.from({ length: totalPages }, () => document.createElement("div")),
  );

  // Rendering every page would download and decode the whole book up front.
  // Render pages as the reader gets near them, and keep them once rendered.
  const renderedRef = useRef(new Set<number>());
  for (let p = page - PRELOAD_PAGES; p <= page + 1 + PRELOAD_PAGES; p++) {
    renderedRef.current.add(p);
  }

  // ── Create / destroy the turn.js instance ──────────────────────────
  useLayoutEffect(() => {
    const el = document.createElement("div");
    el.append(...hosts);
    mountRef.current!.append(el);

    const $book = $(el);
    $book.turn({
      width: pageWidth * 2,
      height: pageHeight,
      page: spreadRef.current,
      display: "double",
      duration: 1000,
      elevation: 50,
      gradients: true,
      acceleration: true,
    });
    instanceRef.current = $book;

    // Fired as soon as a page starts turning, by code or by the reader.
    $book.on("turn", (_e: unknown, nextPage: number) => {
      const spread = getSpreadStart(nextPage);
      if (spread === spreadRef.current) return;
      spreadRef.current = spread;
      onPageChangeRef.current(spread);
    });

    // turn.js peels a corner on hover. Cancel that: a page may only move while
    // it is being turned or while the reader is holding its corner.
    $book.on("start", (e: Event, opts: { page: number }) => {
      const $page = $(hosts[opts.page - 1]);
      if (!$page.data("f")?.corner && !$page.flip("isTurning")) {
        e.preventDefault();
      }
    });

    let pressEvent: MouseEvent | TouchEvent | null = null;
    let grabbedCorner = false;
    const onPress = (e: MouseEvent | TouchEvent) => {
      pressEvent = e;
      grabbedCorner = false;
    };
    $book.on("pressed", () => {
      grabbedCorner = true;
      // turn.js expects the hover peel to have happened before a press, so
      // start the fold here; otherwise a plain corner click gets stuck.
      if (!pressEvent) return;
      const isTouch = "touches" in pressEvent;
      $(document).trigger(
        $.Event(isTouch ? "touchmove" : "mousemove", {
          originalEvent: pressEvent,
          ...(!isTouch && {
            pageX: (pressEvent as MouseEvent).pageX,
            pageY: (pressEvent as MouseEvent).pageY,
          }),
        }),
      );
    });
    // Grabbing a corner also produces a click, which must not reach the page.
    const onClick = (e: MouseEvent) => {
      if (grabbedCorner) e.stopPropagation();
      grabbedCorner = false;
    };
    el.addEventListener("mousedown", onPress, true);
    el.addEventListener("touchstart", onPress, { capture: true, passive: true });
    el.addEventListener("click", onClick, true);

    return () => {
      instanceRef.current = null;
      // This turn.js release has no destroy(). Stop running animations, then
      // drop its document handlers (it is the only jQuery user in the app).
      hosts.forEach((host) => $(host).animatef(false));
      $(document).off("mousemove mouseup touchmove touchend");
      $(hosts).remove();
      $book.remove();
      hosts.forEach((host) => {
        host.removeAttribute("style");
        host.removeAttribute("class");
      });
    };
    // Size, page and disabled changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hosts]);

  // ── Resize ─────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    instanceRef.current?.turn("stop").turn("size", pageWidth * 2, pageHeight);
  }, [pageWidth, pageHeight]);

  // ── Enable / disable corner dragging ───────────────────────────────
  useEffect(() => {
    instanceRef.current?.turn("stop").turn("disable", disabled).turn("update");
  }, [disabled]);

  // ── Flip when the page prop changes ────────────────────────────────
  useEffect(() => {
    const spread = getSpreadStart(page);
    if (spread === spreadRef.current) return;
    spreadRef.current = spread;
    instanceRef.current?.turn("page", spread);
  }, [page]);

  return (
    // isolate: keeps turn.js's page z-indexes below the drawing canvas
    <div ref={mountRef} className="isolate h-full w-full">
      {hosts.map((host, i) =>
        createPortal(
          renderedRef.current.has(i + 1) ? (
            renderPage(i + 1)
          ) : (
            <div className="h-full w-full bg-white" />
          ),
          host,
          i,
        ),
      )}
    </div>
  );
}
