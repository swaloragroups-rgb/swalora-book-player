// ============================================
// DrawLayer — highlighter, pen and eraser on a page
// ============================================
// Marks are SVG inside the page, in page units (see drawing.types): they keep
// their place at every size and turn together with the paper.
// ============================================
import { memo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { selectStrokes, useDrawingStore } from "@/store/useDrawingStore";
import { HIGHLIGHTER_WIDTH, type Stroke } from "@/types/drawing.types";
import { PAGE_ASPECT_RATIO } from "@/utils/constants";

type Point = [number, number];

/** Smooth line: curves through the middle of each pair of points. */
function toPath(points: Point[]): string {
  const f = (n: number) => n.toFixed(1);
  const [first, ...rest] = points;
  let d = `M${f(first![0])} ${f(first![1])}`;
  if (!rest.length) return `${d}l0.1 0`; // a dot
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const [nx, ny] = points[i + 1]!;
    d += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`;
  }
  const last = points[points.length - 1]!;
  return `${d}L${f(last[0])} ${f(last[1])}`;
}

const Line = memo(({ stroke }: { stroke: Stroke }) => (
  <path
    d={stroke.d}
    stroke={stroke.color}
    strokeWidth={stroke.width}
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
  />
));
Line.displayName = "Line";

export default function DrawLayer({ pageNum }: { pageNum: number }) {
  const strokes = useDrawingStore(selectStrokes(pageNum));
  const tool = useDrawingStore((s) => s.activeTool);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const [erased, setErased] = useState<Set<Stroke> | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const points = useRef<Point[]>([]);
  const active = tool !== "none";
  const height = 1000 / PAGE_ASPECT_RATIO;

  if (!active && !strokes.length) return null;

  const at = (e: { clientX: number; clientY: number }): Point => {
    const box = svgRef.current!.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * 1000, ((e.clientY - box.top) / box.height) * height];
  };

  const eraseAt = ([x, y]: Point, already: Set<Stroke>) => {
    const svg = svgRef.current!;
    const reach = 12;
    const next = new Set(already);
    svg.querySelectorAll<SVGPathElement>("[data-strokes] path").forEach((path, i) => {
      const stroke = strokes[i];
      if (!stroke || next.has(stroke)) return;
      const spots = [[0, 0], [-reach, 0], [reach, 0], [0, -reach], [0, reach]];
      const hit = spots.some(([dx, dy]) => {
        const point = svg.createSVGPoint();
        point.x = x + dx!;
        point.y = y + dy!;
        return path.isPointInStroke(point);
      });
      if (hit) next.add(stroke);
    });
    if (next.size !== already.size) setErased(next);
    return next;
  };

  const newStroke = (): Stroke => {
    const s = useDrawingStore.getState();
    return tool === "highlighter"
      ? { tool, color: s.highlightColor, width: HIGHLIGHTER_WIDTH, d: toPath(points.current) }
      : { tool: "pen", color: s.penColor, width: s.penWidth, d: toPath(points.current) };
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current = [at(e)];
    if (tool === "eraser") eraseAt(at(e), new Set());
    else setDraft(newStroke());
  };
  const onMove = (e: PointerEvent) => {
    if (!points.current.length || !e.isPrimary) return;
    if (tool === "eraser") {
      eraseAt(at(e), erased ?? new Set());
      return;
    }
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = at(ev);
      const last = points.current[points.current.length - 1]!;
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 1.5) points.current.push(p);
    }
    setDraft(newStroke());
  };
  const onUp = (e: PointerEvent) => {
    if (!points.current.length || !e.isPrimary) return;
    const { setPageStrokes } = useDrawingStore.getState();
    if (tool === "eraser") {
      if (erased?.size) setPageStrokes(pageNum, strokes.filter((s) => !erased.has(s)));
    } else {
      setPageStrokes(pageNum, [...strokes, newStroke()]);
    }
    points.current = [];
    setDraft(null);
    setErased(null);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 1000 ${height}`}
      preserveAspectRatio="none"
      className={`absolute inset-0 h-full w-full ${active ? "z-30" : "pointer-events-none z-10"}`}
      style={{
        touchAction: active ? "none" : undefined,
        cursor: tool === "eraser" ? "cell" : "crosshair",
      }}
      onPointerDown={active ? onDown : undefined}
      onPointerMove={active ? onMove : undefined}
      onPointerUp={active ? onUp : undefined}
      onPointerCancel={active ? onUp : undefined}
      onClick={(e) => e.stopPropagation()}
      data-draw={pageNum}
    >
      <g data-strokes>
        {strokes.map((stroke, i) => (
          <g key={i} opacity={erased?.has(stroke) ? 0.15 : 1}>
            <Line stroke={stroke} />
          </g>
        ))}
      </g>
      {draft && <Line stroke={draft} />}
    </svg>
  );
}
