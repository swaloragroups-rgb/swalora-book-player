// ============================================
// FlipBook — book with turning pages, two at a time or one
// ============================================
// Our own page-turn engine; no library.
//  • Inner pages fold like paper (see foldGeometry), with light on the curl and
//    shadows on the pages around it. The cover and back turn as stiff boards.
//  • Turn by dragging a page from anywhere, by a click on a corner, or by
//    changing `page`. A turn can be interrupted at any moment.
//  • `single` shows one page: the right half of the book, with the spine at its left
//    edge. Going back is the same turn played backwards.
//  • React renders the pages. While a page turns, only styles are changed
//    directly on the elements, so nothing re-renders during the animation.
// ============================================

import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import type { MouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { getSpreadStart } from "@/utils/pageCalculations";
import { playFlipSound } from "@/utils/flipSound";
import { foldPage, gradientFrom, keepAttached, toClipPath, type Vec } from "./foldGeometry";

/** Pages kept ready on each side, so a turn starts at once. */
const PRELOAD_PAGES = 4;
const TURN_MS = 1500;
const DRAG_START_PX = 8;
/** Stands for the empty back of the sheet in a single-page book. */
const BLANK = 0;

interface FlipBookProps {
  /** Page to show (1-indexed); either page of a spread works. */
  page: number;
  totalPages: number;
  pageWidth: number;
  pageHeight: number;
  /** One page instead of two. No dragging: ZoomArea handles the fingers. */
  single?: boolean;
  /** Pages to have ready on each side. */
  preload?: number;
  /** No dragging, e.g. while drawing. Changing `page` still turns the book. */
  disabled?: boolean;
  /** Called with the first page of the new spread when the reader turns it. */
  onPageChange?: (page: number) => void;
  renderPage: (pageNum: number) => ReactNode;
}

interface Turn {
  forward: boolean;
  from: number; // spread starts
  to: number;
  stiff: boolean;
  /** Single page going back: the corner travels from the far side to its place. */
  reverse: boolean;
  /** Where the corner is held: y of the corner and its position now. */
  cornerY: number;
  corner: Vec;
  /** Turned by a button or key, not by hand. */
  auto?: boolean;
}

/** Gentle all the way: no rush in the middle. */
const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

export default function FlipBook(props: FlipBookProps) {
  const { page, totalPages, pageWidth: W, pageHeight: H, single = false, preload, disabled = false, renderPage } = props;
  const live = useRef(props);
  live.current = props;

  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const rootRef = useRef<HTMLDivElement>(null);
  const castRef = useRef<HTMLDivElement>(null);
  const pageEls = useRef(new Map<number, HTMLDivElement>());
  const spreadOf = (p: number) => (live.current.single ? p : getSpreadStart(p));
  const shownRef = useRef(spreadOf(page)); // spread lying open
  const turnRef = useRef<Turn | null>(null);
  const frameRef = useRef(0);
  const draggedRef = useRef(false);

  /** [left, right] pages of a spread; null where the table shows. */
  const pagesOf = (start: number): [number | null, number | null] => {
    if (live.current.single || start === 1) return [null, start];
    return [start, start + 1 <= live.current.totalPages ? start + 1 : null];
  };

  // ── Painting ───────────────────────────────────────────────────────
  const paint = () => {
    const { pageWidth: w, pageHeight: h } = live.current;
    const turn = turnRef.current;
    const styles = new Map<number, Partial<CSSStyleDeclaration> & { shade?: string }>();
    const put = (
      num: number | null,
      side: "left" | "right",
      zIndex: number,
      extra: Partial<CSSStyleDeclaration> & { shade?: string } = {},
    ) => {
      if (num !== null) styles.set(num, { transform: `translateX(${side === "left" ? 0 : w}px)`, zIndex: `${zIndex}`, ...extra });
    };
    const cast = castRef.current!;
    cast.style.visibility = "hidden";

    if (!turn) {
      const [left, right] = pagesOf(shownRef.current);
      put(left, "left", 2);
      put(right, "right", 2);
    } else {
      const forward = turn.forward || turn.reverse;
      const old = pagesOf(turn.reverse ? turn.to : turn.from);
      const next = pagesOf(turn.reverse ? turn.from : turn.to);
      const [front, back] = live.current.single ? [old[1], BLANK] : forward ? [old[1], next[0]] : [old[0], next[1]];
      const [resting, uncovered] = forward ? [old[0], next[1]] : [old[1], next[0]];
      const near = forward ? "right" : "left"; // side the page leaves
      const far = forward ? "left" : "right";
      const progress = (w - turn.corner.x) / (2 * w);
      put(resting, far, 2);

      if (turn.stiff) {
        const angle = Math.min(1, Math.max(0, progress)) * 180;
        const light = Math.sin((angle * Math.PI) / 180);
        put(uncovered, near, 1, { shade: `rgba(0,0,0,${(0.35 * (1 - angle / 180)).toFixed(3)})` });
        const board = (num: number | null, side: "left" | "right", degrees: number) =>
          put(num, side, 5, {
            transformOrigin: side === "left" ? "100% 50%" : "0 50%",
            transform: `translateX(${side === "left" ? 0 : w}px) perspective(${w * 5}px) rotateY(${degrees.toFixed(2)}deg)`,
            shade: `rgba(0,0,0,${(0.28 * light).toFixed(3)})`,
          });
        if (angle < 90) board(front, near, forward ? -angle : angle);
        else board(back, far, forward ? 180 - angle : angle - 180);
      } else {
        const fold = foldPage(turn.corner, turn.cornerY, w, h);
        if (!fold) {
          put(front, near, 3);
        } else {
          // Mirror x when a left page is turning.
          const flip = (p: Vec): Vec => (forward ? p : { x: w - p.x, y: p.y });
          const flipDir = (v: Vec): Vec => (forward ? v : { x: -v.x, y: v.y });
          const { normal: n, mid } = fold;
          const curl = Math.sin(Math.PI * Math.min(1, Math.max(0, progress))); // 0 flat … 1 upright
          const dark = (a: number) => `rgba(20,12,4,${(a * curl).toFixed(3)})`;
          const lit = (a: number) => `rgba(255,255,255,${(a * curl).toFixed(3)})`;

          // Uncovered page: shadow of the lifted sheet, strongest at the fold.
          put(uncovered, near, 1, {
            shade: gradientFrom(flip(mid), flipDir({ x: -n.x, y: -n.y }), w, h, [
              [0, dark(0.5)],
              [w * 0.06, dark(0.24)],
              [w * 0.3, "rgba(20,12,4,0)"],
            ]),
          });
          // Part still lying flat: starts to bend just before the fold.
          put(front, near, 3, {
            clipPath: toClipPath(fold.flat.map(flip)),
            shade: gradientFrom(flip(mid), flipDir(n), w, h, [
              [0, dark(0.2)],
              [w * 0.05, dark(0.06)],
              [w * 0.14, "rgba(20,12,4,0)"],
            ]),
          });

          // Back of the sheet. A spot printed at x on the front is at W − x on
          // the back, so the matrix below is "mirror, then reflect in the fold".
          const a = 2 * n.x * n.x - 1;
          const b = 2 * n.x * n.y;
          const origin = fold.reflect({ x: w, y: 0 });
          const spineX = w;
          const matrix = forward
            ? [a, b, -b, 1 - 2 * n.y * n.y, spineX + origin.x, origin.y]
            : [a, -b, b, 1 - 2 * n.y * n.y, spineX - fold.reflect({ x: 0, y: 0 }).x, fold.reflect({ x: 0, y: 0 }).y];
          // Forward: back page's own x = W − x. Backward: the mirror cancels that.
          const own = (p: Vec): Vec => (forward ? { x: w - p.x, y: p.y } : p);
          const ownAway: Vec = forward ? { x: n.x, y: -n.y } : { x: -n.x, y: -n.y };
          if (back !== null) {
            styles.set(back, {
              transform: `matrix(${matrix.map((v) => v.toFixed(5)).join(",")})`,
              zIndex: "5",
              clipPath: toClipPath(fold.flap.map(own)),
              shade: gradientFrom(own(mid), ownAway, w, h, [
                [0, dark(0.42)],
                [w * 0.025, dark(0.16)],
                [w * 0.07, lit(0.5)],
                [w * 0.12, lit(0.18)],
                [w * 0.2, dark(0.05)],
                [w * 0.45, "rgba(20,12,4,0)"],
              ]),
            });
          }

          // Shadow that the free edge throws on the page it is moving over.
          const edge = fold.flap.filter((p) => Math.abs(p.x - w) < 0.01).map(fold.reflect);
          if (edge.length >= 2) {
            const [e1, e2] = [edge[0]!, edge[edge.length - 1]!];
            const dir = { x: 1 - 2 * n.x * n.x, y: -2 * n.x * n.y }; // "outwards", mirrored in the fold
            const reach = w * 0.09;
            const spread = (p: Vec): Vec => ({ x: forward ? w + p.x : w - p.x, y: p.y });
            const grow = (p: Vec): Vec => ({ x: p.x + dir.x * reach, y: p.y + dir.y * reach });
            cast.style.visibility = "visible";
            cast.style.clipPath = toClipPath([e1, e2, grow(e2), grow(e1)].map(spread));
            cast.style.background = gradientFrom(spread(e1), flipDir(dir), w * 2, h, [
              [0, dark(0.34)],
              [reach * 0.35, dark(0.14)],
              [reach, "rgba(20,12,4,0)"],
            ]);
          }
        }
      }
    }

    pageEls.current.forEach((el, num) => {
      const style = styles.get(num);
      const shade = el.lastElementChild as HTMLElement;
      el.style.visibility = style ? "visible" : "hidden";
      el.style.transform = style?.transform ?? "";
      el.style.transformOrigin = style?.transformOrigin ?? "0 0";
      el.style.clipPath = style?.clipPath ?? "none";
      el.style.zIndex = style?.zIndex ?? "0";
      shade.style.background = style?.shade ?? "none";
    });
  };

  useLayoutEffect(paint); // after every render: new pages get their place

  // ── Moving ─────────────────────────────────────────────────────────
  const stopFrames = () => cancelAnimationFrame(frameRef.current);

  /** Ends the turn: the page lies at `spread`. */
  const settle = (spread: number) => {
    stopFrames();
    turnRef.current = null;
    shownRef.current = spread;
    paint();
    rerender();
  };

  /** Moves the held corner to one side; `lift` raises it on the way. */
  const animateTo = (complete: boolean, ms: number, ease: (t: number) => number, lift: number, done: () => void) => {
    stopFrames();
    const turn = turnRef.current!;
    const start = { ...turn.corner };
    // Counted from frame to frame: after a busy moment the page goes on where it was, without a jump.
    let elapsed = 0;
    let last = 0;
    const step = (now: number) => {
      const { pageWidth: w, pageHeight: h } = live.current;
      elapsed += last ? Math.min(50, now - last) : 0;
      last = now;
      const t = Math.min(1, elapsed / ms);
      const k = ease(t);
      const end = { x: complete !== turn.reverse ? -w : w, y: turn.cornerY };
      const up = Math.sin(Math.PI * k) * lift * h * (turn.cornerY > 0 ? -1 : 1);
      turn.corner = keepAttached(
        { x: start.x + (end.x - start.x) * k, y: start.y + (end.y - start.y) * k + up },
        turn.cornerY, w, h,
      );
      if (t >= 1) return done();
      paint();
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  };

  const begin = (to: number, cornerY: number): Turn => {
    const from = shownRef.current;
    const { single: isSingle, pageWidth: w } = live.current;
    const alone = (start: number) => !isSingle && pagesOf(start).includes(null);
    const reverse = !!isSingle && to < from;
    return {
      forward: to > from,
      reverse,
      from,
      to,
      stiff: alone(from) || alone(to),
      cornerY,
      corner: { x: reverse ? -w : w, y: cornerY },
    };
  };

  // ── Turn when the page prop changes ────────────────────────────────
  const turnToPage = () => {
    const target = spreadOf(live.current.page);
    if (target === shownRef.current) return;
    turnRef.current = { ...begin(target, live.current.pageHeight), auto: true };
    playFlipSound(TURN_MS * 0.25);
    animateTo(true, TURN_MS, easeInOut, 0.16, () => settle(target));
  };

  useEffect(() => {
    const running = turnRef.current;
    if (running) {
      if (running.to === spreadOf(page)) return; // on its way there
      if (running.auto) {
        // Pressed again during a turn: let that page fall quickly, then turn the next.
        animateTo(true, 240, easeOut, 0, () => {
          settle(running.to);
          turnToPage();
        });
        return;
      }
      settle(shownRef.current);
    }
    turnToPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => stopFrames, []);

  // ── Dragging a page ────────────────────────────────────────────────
  const finishByReader = (complete: boolean) => {
    const turn = turnRef.current!;
    const { pageWidth: w } = live.current;
    if (complete) playFlipSound();
    const left = Math.abs((complete ? -w : w) - turn.corner.x) / (2 * w);
    animateTo(complete, 180 + left * 620, easeOut, turn.stiff ? 0 : 0.04, () => {
      settle(complete ? turn.to : turn.from);
      if (complete) live.current.onPageChange?.(turn.to);
    });
  };

  /** Pointer position on the page: x from the spine outwards. */
  const locate = (e: { clientX: number; clientY: number }) => {
    const box = rootRef.current!.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    return { x: Math.abs(x), signed: x, y: e.clientY - box.top, onRight: x > 0 };
  };

  const neighbour = (forward: boolean): number | null => {
    const at = shownRef.current;
    if (!forward) return at === 1 ? null : getSpreadStart(Math.max(1, at - 1));
    const next = at === 1 ? 2 : at + 2;
    return next <= live.current.totalPages ? next : null;
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    draggedRef.current = false;
    if (live.current.single || live.current.disabled || turnRef.current || e.button !== 0 || !e.isPrimary) return;
    const from = locate(e);
    const { onRight } = from;
    const to = neighbour(onRight);
    if (to === null) return;
    const pointer = e.pointerId;
    let last = { x: e.clientX, time: e.timeStamp };
    let speed = 0; // px per ms towards the other side

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      const { pageWidth: w, pageHeight: h } = live.current;
      const dx = ev.clientX - e.clientX;
      const dy = ev.clientY - e.clientY;
      let turn = turnRef.current;
      if (!turn) {
        const inwards = onRight ? -dx : dx;
        if (inwards < DRAG_START_PX || Math.abs(dy) > Math.abs(dx) * 1.5) return;
        turn = turnRef.current = begin(to, from.y > h / 2 ? h : 0);
        draggedRef.current = true;
      }
      const elapsed = ev.timeStamp - last.time;
      if (elapsed > 0) speed = ((onRight ? last.x - ev.clientX : ev.clientX - last.x) / elapsed) * 0.6 + speed * 0.4;
      last = { x: ev.clientX, time: ev.timeStamp };
      // Held in the middle of the page the corner has further to go than the hand.
      const reach = (2 * w) / (w + from.x);
      const now = locate(ev);
      const moved = from.signed - now.signed;
      turn.corner = keepAttached(
        { x: Math.min(w, w - (onRight ? moved : -moved) * reach), y: turn.cornerY + (now.y - from.y) * 0.8 },
        turn.cornerY, w, h,
      );
      paint();
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (!draggedRef.current || !turnRef.current) return;
      const { pageWidth: w } = live.current;
      const progress = (w - turnRef.current.corner.x) / (2 * w);
      finishByReader(ev.type === "pointerup" && (speed > 0.35 || (progress > 0.35 && speed > -0.35)));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  // A drag must not also click the page; a click on a corner turns it.
  const onClickCapture = (e: MouseEvent) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      e.stopPropagation();
      return;
    }
    if (live.current.single || live.current.disabled || (e.target as Element).closest("button, a, textarea")) return;
    const { pageWidth: w, pageHeight: h } = live.current;
    const at = locate(e);
    const size = w * 0.11;
    if (at.x < w - size || (at.y > size && at.y < h - size)) return;
    const to = neighbour(at.onRight);
    if (to === null) return;
    e.stopPropagation();
    if (!turnRef.current) live.current.onPageChange?.(to);
  };

  // ── Pages to render ────────────────────────────────────────────────
  const needed = new Set<number>();
  const ahead = preload ?? PRELOAD_PAGES;
  for (const start of [shownRef.current, spreadOf(page)]) {
    for (let p = start - ahead; p <= start + (single ? 0 : 1) + ahead; p++) {
      if (p >= 1 && p <= totalPages) needed.add(p);
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative isolate"
      style={{ width: W * 2, height: H, left: single ? -W : 0, touchAction: disabled ? undefined : "none" }}
      onPointerDown={onPointerDown}
      onClickCapture={onClickCapture}
      data-flipbook={single ? undefined : ""}
    >
      {[...needed].sort((a, b) => a - b).map((num) => (
        <div
          key={num}
          ref={(el) => {
            if (el) pageEls.current.set(num, el);
            else pageEls.current.delete(num);
          }}
          className="absolute left-0 top-0 overflow-hidden bg-white [backface-visibility:hidden]"
          style={{ width: W, height: H }}
          data-page={num}
        >
          {renderPage(num)}
          {/* Paper curves into the spine */}
          {!single && <div
            className={`pointer-events-none absolute inset-y-0 z-30 w-[7%] ${
              num % 2 ? "left-0 bg-linear-to-r" : "right-0 bg-linear-to-l"
            } from-black/20 via-black/5 to-transparent`}
          />}
          {/* Light and shadow while turning; must stay the last child */}
          <div className="pointer-events-none absolute inset-0 z-40" />
        </div>
      ))}
      {single && (
        <div
          ref={(el) => {
            if (el) pageEls.current.set(BLANK, el);
            else pageEls.current.delete(BLANK);
          }}
          className="pointer-events-none absolute left-0 top-0 bg-white"
          style={{ width: W, height: H }}
        >
          <div className="absolute inset-0" />
        </div>
      )}
      <div ref={castRef} className="pointer-events-none absolute inset-0 z-[4]" />
    </div>
  );
}
