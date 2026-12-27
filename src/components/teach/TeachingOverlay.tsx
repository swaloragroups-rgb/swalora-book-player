// ============================================
// TeachingOverlay — spotlight and curtain over the page
// ============================================
import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Circle, GripHorizontal, Minus, Plus, Square } from "lucide-react";
import { useUIStore } from "@/store/useUIStore";
import { useDrawingStore } from "@/store/useDrawingStore";

export default function TeachingOverlay() {
  const tool = useUIStore((s) => s.teachTool);
  if (tool === "spotlight") return <Spotlight />;
  if (tool === "curtain") return <Curtain />;
  return null;
}

/** Everything dark except one spot. Drag anywhere to move it. */
function Spotlight() {
  const isDrawing = useDrawingStore((s) => s.activeTool !== "none");
  const [at, setAt] = useState({ x: innerWidth / 2, y: innerHeight * 0.42 });
  const [size, setSize] = useState(Math.min(320, innerWidth * 0.6));
  const [round, setRound] = useState(true);
  const move = (e: PointerEvent) => {
    if (e.buttons) setAt({ x: e.clientX, y: e.clientY });
  };
  const resize = (k: number) => setSize((s) => Math.min(1400, Math.max(120, s * k)));
  const width = round ? size : size * 1.8;

  return (
    <div
      className="fixed inset-0 z-[81] cursor-move touch-none overflow-hidden"
      style={{ bottom: "var(--teach-h)", left: "var(--side-w)", pointerEvents: isDrawing ? "none" : "auto" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onWheel={(e) => resize(e.deltaY < 0 ? 1.1 : 0.9)}
      data-spotlight
    >
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `calc(${at.x}px - var(--side-w))`, top: at.y, width, height: size, borderRadius: round ? "50%" : 16, boxShadow: "0 0 0 300vmax rgba(2,6,23,.86)" }}
      />
      <div className="pointer-events-auto absolute right-3 top-3 flex gap-1 rounded-xl bg-white p-1 shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
        <Control label="Smaller" onClick={() => resize(0.8)}><Minus /></Control>
        <Control label="Larger" onClick={() => resize(1.25)}><Plus /></Control>
        <Control label={round ? "Rectangle" : "Circle"} onClick={() => setRound(!round)}>{round ? <Square /> : <Circle />}</Control>
      </div>
    </div>
  );
}

/** Covers the screen; pull it down to uncover the page line by line. */
function Curtain() {
  const [top, setTop] = useState(innerHeight * 0.3);
  const grab = useRef(0);
  const limit = (y: number) => Math.min(innerHeight - 140, Math.max(0, y));
  return (
    <div
      className="fixed right-0 z-[81] cursor-ns-resize touch-none bg-slate-800 shadow-[0_-6px_24px_rgba(2,6,23,.5)]"
      style={{ top, bottom: "var(--teach-h)", left: "var(--side-w)" }}
      role="slider"
      aria-label="Curtain"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((top / innerHeight) * 100)}
      tabIndex={0}
      onKeyDown={(e) => {
        const step = e.key === "ArrowDown" ? 24 : e.key === "ArrowUp" ? -24 : 0;
        if (step) setTop((t) => limit(t + step));
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current = e.clientY - top;
      }}
      onPointerMove={(e) => e.buttons && setTop(limit(e.clientY - grab.current))}
      data-curtain
    >
      <div className="flex h-14 items-center justify-center gap-2 border-b border-slate-600 text-base font-semibold text-white">
        <GripHorizontal size={28} /> Pull down to show more
      </div>
    </div>
  );
}

function Control({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="flex h-14 w-14 items-center justify-center rounded-lg text-slate-800 hover:bg-slate-100">
      {children}
    </button>
  );
}
