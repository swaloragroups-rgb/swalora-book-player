// ============================================
// Highlights saved by the first version of the player
// ============================================
// They were Fabric.js objects in screen pixels, without the page size they
// were drawn at. The size a page has in this window now is the best guess.
// ============================================
import type { Stroke } from "@/types/drawing.types";
import { PAGE_ASPECT_RATIO } from "./constants";

/** Same sums as BookViewer: page width in this window. */
function likelyPageWidth(): number {
  const isMobile = innerWidth < 768;
  const height = innerHeight - (isMobile ? 108 : 124);
  const width = isMobile ? innerWidth - 164 : (innerWidth - 312) / 2;
  return Math.max(100, Math.min(width, height * PAGE_ASPECT_RATIO));
}

function toHexa(color: string): string {
  if (/^#[0-9a-f]{8}$/i.test(color)) return color;
  if (/^#[0-9a-f]{6}$/i.test(color)) return `${color}66`;
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [];
  if (parts.length < 3) return "#facc1566";
  const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${hex(parts[0]!)}${hex(parts[1]!)}${hex(parts[2]!)}${hex((parts[3] ?? 0.4) * 255)}`;
}

export function convertOldDrawings(data: Record<number, string>): Record<number, Stroke[]> {
  const scale = 1000 / likelyPageWidth();
  const result: Record<number, Stroke[]> = {};
  for (const [page, json] of Object.entries(data)) {
    try {
      const strokes = (JSON.parse(json).objects ?? []).flatMap((obj: any): Stroke[] => {
        if (!Array.isArray(obj.path)) return [];
        const xs: number[] = obj.path.flatMap((c: any[]) => c.slice(1).filter((_, i) => i % 2 === 0));
        const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
        const placed =
          obj.originX === "center" ? obj.left : obj.left + ((obj.width ?? 0) + (obj.strokeWidth ?? 0)) / 2;
        const dx = placed - middle; // right-hand pages were shifted by the page width
        const d = obj.path
          .map(([cmd, ...n]: [string, ...number[]]) =>
            cmd + n.map((v, i) => ((i % 2 ? v : v + dx) * scale).toFixed(1)).join(" "),
          )
          .join("");
        return [{ tool: "highlighter", color: toHexa(String(obj.stroke)), width: (obj.strokeWidth ?? 20) * scale, d }];
      });
      if (strokes.length) result[Number(page)] = strokes;
    } catch {
      // unreadable page: leave it out
    }
  }
  return result;
}
