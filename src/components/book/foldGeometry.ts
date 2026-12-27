// ============================================
// foldGeometry — the maths of folding a sheet of paper
// ============================================
// Written for this player from first principles.
//
// Coordinates are those of the RIGHT page: x runs from the spine (0) to the
// outer edge (W), y from top (0) to bottom (H). Turning a left page is the
// same picture seen in a mirror, so FlipBook mirrors the result.
//
// The reader holds a corner C and moves it to P. Paper does not stretch, so the
// fold is the line half way between C and P, at right angles to CP. Everything
// on C's side of that line is lifted over and lies mirrored across the fold.
// ============================================

export interface Vec {
  x: number;
  y: number;
}

export interface Fold {
  /** Part of the page that still lies flat. */
  flat: Vec[];
  /** Part that is folded over (where it was printed, before folding). */
  flap: Vec[];
  /** A point on the fold, and the unit vector across it towards the spine side. */
  mid: Vec;
  normal: Vec;
  reflect: (p: Vec) => Vec;
}

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

function pullWithin(p: Vec, center: Vec, radius: number): Vec {
  const d = distance(p, center);
  if (d <= radius) return p;
  const k = radius / d;
  return { x: center.x + (p.x - center.x) * k, y: center.y + (p.y - center.y) * k };
}

/** The sheet is held by the spine, so the corner can only reach so far. */
export function keepAttached(p: Vec, cornerY: number, w: number, h: number): Vec {
  const near = { x: 0, y: cornerY };
  const far = { x: 0, y: h - cornerY };
  return pullWithin(pullWithin(p, near, w), far, Math.hypot(w, h));
}

/** Part of a polygon where side(point) >= 0. */
function cut(polygon: Vec[], side: (p: Vec) => number): Vec[] {
  const out: Vec[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  });
  return out;
}

/** Returns null while the corner has not really moved yet. */
export function foldPage(p: Vec, cornerY: number, w: number, h: number): Fold | null {
  const corner = { x: w, y: cornerY };
  const length = distance(p, corner);
  if (length < 0.5) return null;
  const normal = { x: (p.x - corner.x) / length, y: (p.y - corner.y) / length };
  const mid = { x: (p.x + corner.x) / 2, y: (p.y + corner.y) / 2 };
  const side = (q: Vec) => (q.x - mid.x) * normal.x + (q.y - mid.y) * normal.y;
  const sheet = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  return {
    flat: cut(sheet, side),
    flap: cut(sheet, (q) => -side(q)),
    mid,
    normal,
    reflect: (q) => {
      const s = side(q);
      return { x: q.x - 2 * s * normal.x, y: q.y - 2 * s * normal.y };
    },
  };
}

/**
 * CSS gradient that starts on the line through `from` and runs along the unit
 * vector `along`. `stops` are [pixels from the line, colour].
 */
export function gradientFrom(from: Vec, along: Vec, w: number, h: number, stops: [number, string][]): string {
  const length = Math.abs(w * along.x) + Math.abs(h * along.y);
  const start = (from.x - w / 2) * along.x + (from.y - h / 2) * along.y + length / 2;
  const list = stops.map(([at, color]) => `${color} ${(start + at).toFixed(1)}px`).join(",");
  return `linear-gradient(${Math.atan2(along.x, -along.y).toFixed(4)}rad,${list})`;
}

export const toClipPath = (polygon: Vec[]) =>
  polygon.length < 3
    ? "polygon(0 0,0 0,0 0)"
    : `polygon(${polygon.map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(",")})`;
