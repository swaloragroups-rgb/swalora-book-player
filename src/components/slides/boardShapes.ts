// Shape catalogue for the Slide Board.
// Every closed shape is a function that returns SVG path data for a w × h box,
// so the same definition draws both the picker icon and the shape on the board.

export type PathFn = (w: number, h: number) => string;
export type LineKind = "straight" | "elbow" | "curve";
export type LineHeads = "none" | "end" | "both";

export type ShapeDef = { id: string; label: string } & (
  | { type: "path"; path: PathFn }
  | { type: "line"; line: LineKind; heads: LineHeads }
);

const n = (value: number) => Math.round(value * 100) / 100;

/** Polygon from points given as 0..1 fractions of the box. */
const poly =
  (...points: [number, number][]): PathFn =>
  (w, h) =>
    `M${points.map(([x, y]) => `${n(x * w)} ${n(y * h)}`).join("L")}Z`;

/** Stretches points so that they touch all four sides of the unit box. */
function fit(points: [number, number][]): [number, number][] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return points.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
}

const star = (tips: number, inner: number): PathFn =>
  poly(
    ...fit(
      Array.from({ length: tips * 2 }, (_, i): [number, number] => {
        const angle = -Math.PI / 2 + (i * Math.PI) / tips;
        const radius = i % 2 ? inner : 1;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius];
      }),
    ),
  );

const regular = (sides: number, offset = 0): PathFn =>
  poly(
    ...fit(
      Array.from({ length: sides }, (_, i): [number, number] => {
        const angle = -Math.PI / 2 + ((i + offset) * 2 * Math.PI) / sides;
        return [Math.cos(angle), Math.sin(angle)];
      }),
    ),
  );

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 0 1 ${n(cx + rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 0 1 ${n(cx - rx)} ${n(cy)}Z`;

const box = (x: number, y: number, w: number, h: number) =>
  `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;

const shape = (id: string, label: string, path: PathFn): ShapeDef => ({ type: "path", id, label, path });
const line = (id: string, label: string, kind: LineKind, heads: LineHeads): ShapeDef => ({ type: "line", id, label, line: kind, heads });

export const RECTANGLE = shape("rect", "Rectangle", (w, h) => box(0, 0, w, h));

export const SHAPE_GROUPS: { title: string; shapes: ShapeDef[] }[] = [
  {
    title: "Lines",
    shapes: [
      line("line", "Line", "straight", "none"),
      line("arrow", "Arrow", "straight", "end"),
      line("arrow-both", "Double arrow", "straight", "both"),
      line("elbow", "Elbow connector", "elbow", "none"),
      line("elbow-arrow", "Elbow arrow", "elbow", "end"),
      line("elbow-both", "Elbow double arrow", "elbow", "both"),
      line("curve", "Curve", "curve", "none"),
      line("curve-arrow", "Curved arrow", "curve", "end"),
      line("curve-both", "Curved double arrow", "curve", "both"),
    ],
  },
  {
    title: "Rectangles",
    shapes: [
      RECTANGLE,
      shape("round-rect", "Rounded rectangle", (w, h) => {
        const r = n(Math.min(w, h) * 0.18);
        return `M${r} 0H${n(w - r)}A${r} ${r} 0 0 1 ${n(w)} ${r}V${n(h - r)}A${r} ${r} 0 0 1 ${n(w - r)} ${n(h)}H${r}A${r} ${r} 0 0 1 0 ${n(h - r)}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
      }),
      shape("snip-rect", "Snipped corner", (w, h) => {
        const c = Math.min(w, h) * 0.25;
        return `M0 0H${n(w - c)}L${n(w)} ${n(c)}V${n(h)}H0Z`;
      }),
      shape("snip-top", "Snipped top corners", (w, h) => {
        const c = Math.min(w, h) * 0.25;
        return `M${n(c)} 0H${n(w - c)}L${n(w)} ${n(c)}V${n(h)}H0V${n(c)}Z`;
      }),
      shape("round-top", "Rounded top corners", (w, h) => {
        const r = n(Math.min(w, h) * 0.3);
        return `M${r} 0H${n(w - r)}A${r} ${r} 0 0 1 ${n(w)} ${r}V${n(h)}H0V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
      }),
    ],
  },
  {
    title: "Basic Shapes",
    shapes: [
      shape("ellipse", "Circle / oval", (w, h) => ellipse(w / 2, h / 2, w / 2, h / 2)),
      shape("triangle", "Triangle", poly([0.5, 0], [1, 1], [0, 1])),
      shape("right-triangle", "Right triangle", poly([0, 0], [1, 1], [0, 1])),
      shape("parallelogram", "Parallelogram", poly([0.25, 0], [1, 0], [0.75, 1], [0, 1])),
      shape("trapezoid", "Trapezoid", poly([0.22, 0], [0.78, 0], [1, 1], [0, 1])),
      shape("diamond", "Diamond", poly([0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5])),
      shape("pentagon", "Pentagon", regular(5)),
      shape("hexagon", "Hexagon", poly([0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5])),
      shape("heptagon", "Heptagon", regular(7)),
      shape("octagon", "Octagon", regular(8, 0.5)),
      shape("cross", "Cross", poly([0.33, 0], [0.67, 0], [0.67, 0.33], [1, 0.33], [1, 0.67], [0.67, 0.67], [0.67, 1], [0.33, 1], [0.33, 0.67], [0, 0.67], [0, 0.33], [0.33, 0.33])),
      shape("l-shape", "L shape", poly([0, 0], [0.45, 0], [0.45, 0.55], [1, 0.55], [1, 1], [0, 1])),
      shape("frame", "Frame", (w, h) => {
        const t = Math.min(w, h) * 0.18;
        return box(0, 0, w, h) + box(t, t, w - 2 * t, h - 2 * t);
      }),
      shape("donut", "Donut", (w, h) => ellipse(w / 2, h / 2, w / 2, h / 2) + ellipse(w / 2, h / 2, w * 0.28, h * 0.28)),
      shape("half-circle", "Half circle", (w, h) => `M0 ${n(h)}A${n(w / 2)} ${n(h)} 0 0 1 ${n(w)} ${n(h)}Z`),
      shape("pie", "Pie", (w, h) => `M${n(w / 2)} ${n(h / 2)}V0A${n(w / 2)} ${n(h / 2)} 0 1 0 ${n(w)} ${n(h / 2)}Z`),
      shape("cylinder", "Cylinder", (w, h) => {
        const e = h * 0.14;
        const arc = `A${n(w / 2)} ${n(e)} 0 0 1`;
        return `M0 ${n(e)}${arc} ${n(w)} ${n(e)}V${n(h - e)}${arc} 0 ${n(h - e)}ZM${n(w)} ${n(e)}${arc} 0 ${n(e)}`;
      }),
      shape("cube", "Cube", (w, h) => {
        const d = Math.min(w, h) * 0.25;
        const [x, y] = [n(w - d), n(d)];
        return `M0 ${y}L${y} 0H${n(w)}V${n(h - d)}L${x} ${n(h)}H0ZM0 ${y}H${x}M${x} ${y}L${n(w)} 0M${x} ${y}V${n(h)}`;
      }),
      shape("smiley", "Smiley", (w, h) =>
        ellipse(w / 2, h / 2, w / 2, h / 2) +
        ellipse(w * 0.34, h * 0.36, w * 0.045, h * 0.06) +
        ellipse(w * 0.66, h * 0.36, w * 0.045, h * 0.06) +
        `M${n(w * 0.75)} ${n(h * 0.62)}Q${n(w / 2)} ${n(h * 0.95)} ${n(w * 0.25)} ${n(h * 0.62)}`),
      shape("heart", "Heart", (w, h) =>
        `M${n(w / 2)} ${n(h)}C${n(w * 0.1)} ${n(h * 0.68)} 0 ${n(h * 0.5)} 0 ${n(h * 0.28)}C0 ${n(h * -0.08)} ${n(w * 0.4)} ${n(h * -0.1)} ${n(w / 2)} ${n(h * 0.22)}C${n(w * 0.6)} ${n(h * -0.1)} ${n(w)} ${n(h * -0.08)} ${n(w)} ${n(h * 0.28)}C${n(w)} ${n(h * 0.5)} ${n(w * 0.9)} ${n(h * 0.68)} ${n(w / 2)} ${n(h)}Z`),
      shape("bolt", "Lightning", poly([0.55, 0], [0.1, 0.57], [0.44, 0.57], [0.3, 1], [0.9, 0.38], [0.54, 0.38], [0.8, 0])),
      shape("moon", "Moon", (w, h) =>
        `M${n(w * 0.85)} 0C${n(w * -0.1)} 0 ${n(w * -0.1)} ${n(h)} ${n(w * 0.85)} ${n(h)}C${n(w * 0.4)} ${n(h * 0.78)} ${n(w * 0.4)} ${n(h * 0.22)} ${n(w * 0.85)} 0Z`),
      shape("cloud", "Cloud", (w, h) => {
        const p = (x: number, y: number) => `${n(x * w)} ${n(y * h)}`;
        return `M${p(0.22, 0.95)}C${p(-0.04, 0.95)} ${p(-0.07, 0.52)} ${p(0.15, 0.48)}C${p(0.1, 0.18)} ${p(0.35, 0.08)} ${p(0.45, 0.24)}C${p(0.55, -0.06)} ${p(0.88, 0.02)} ${p(0.83, 0.38)}C${p(1.07, 0.42)} ${p(1.05, 0.95)} ${p(0.78, 0.95)}Z`;
      }),
    ],
  },
  {
    title: "Brackets",
    shapes: [
      shape("bracket-left", "Left bracket", (w, h) => `M${n(w * 0.4)} 0H0V${n(h)}H${n(w * 0.4)}`),
      shape("bracket-right", "Right bracket", (w, h) => `M0 0H${n(w * 0.4)}V${n(h)}H0`),
      shape("brace-left", "Left brace", (w, h) => {
        const [m, e] = [n(w * 0.2), n(w * 0.4)];
        return `M${e} 0Q${m} 0 ${m} ${n(h * 0.12)}V${n(h * 0.38)}Q${m} ${n(h / 2)} 0 ${n(h / 2)}Q${m} ${n(h / 2)} ${m} ${n(h * 0.62)}V${n(h * 0.88)}Q${m} ${n(h)} ${e} ${n(h)}`;
      }),
      shape("brace-right", "Right brace", (w, h) => {
        const [m, e] = [n(w * 0.2), n(w * 0.4)];
        return `M0 0Q${m} 0 ${m} ${n(h * 0.12)}V${n(h * 0.38)}Q${m} ${n(h / 2)} ${e} ${n(h / 2)}Q${m} ${n(h / 2)} ${m} ${n(h * 0.62)}V${n(h * 0.88)}Q${m} ${n(h)} 0 ${n(h)}`;
      }),
    ],
  },
  {
    title: "Block Arrows",
    shapes: [
      shape("arrow-right", "Right arrow", poly([0, 0.28], [0.6, 0.28], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.72], [0, 0.72])),
      shape("arrow-left", "Left arrow", poly([1, 0.28], [0.4, 0.28], [0.4, 0], [0, 0.5], [0.4, 1], [0.4, 0.72], [1, 0.72])),
      shape("arrow-up", "Up arrow", poly([0.28, 1], [0.28, 0.4], [0, 0.4], [0.5, 0], [1, 0.4], [0.72, 0.4], [0.72, 1])),
      shape("arrow-down", "Down arrow", poly([0.28, 0], [0.28, 0.6], [0, 0.6], [0.5, 1], [1, 0.6], [0.72, 0.6], [0.72, 0])),
      shape("arrow-left-right", "Left-right arrow", poly([0, 0.5], [0.28, 0], [0.28, 0.28], [0.72, 0.28], [0.72, 0], [1, 0.5], [0.72, 1], [0.72, 0.72], [0.28, 0.72], [0.28, 1])),
      shape("arrow-up-down", "Up-down arrow", poly([0.5, 0], [1, 0.28], [0.72, 0.28], [0.72, 0.72], [1, 0.72], [0.5, 1], [0, 0.72], [0.28, 0.72], [0.28, 0.28], [0, 0.28])),
      shape("arrow-bent", "Bent arrow", poly([0, 1], [0, 0.2], [0.65, 0.2], [0.65, 0], [1, 0.35], [0.65, 0.7], [0.65, 0.5], [0.28, 0.5], [0.28, 1])),
      shape("arrow-notched", "Notched arrow", poly([0, 0.25], [0.6, 0.25], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.75], [0, 0.75], [0.2, 0.5])),
      shape("arrow-pentagon", "Pentagon arrow", poly([0, 0], [0.7, 0], [1, 0.5], [0.7, 1], [0, 1])),
      shape("chevron", "Chevron", poly([0, 0], [0.65, 0], [1, 0.5], [0.65, 1], [0, 1], [0.35, 0.5])),
    ],
  },
  {
    title: "Equation Shapes",
    shapes: [
      shape("plus", "Plus", poly([0.4, 0], [0.6, 0], [0.6, 0.4], [1, 0.4], [1, 0.6], [0.6, 0.6], [0.6, 1], [0.4, 1], [0.4, 0.6], [0, 0.6], [0, 0.4], [0.4, 0.4])),
      shape("minus", "Minus", (w, h) => box(0, h * 0.4, w, h * 0.2)),
      shape("multiply", "Multiply", poly([0.16, 0], [0.5, 0.34], [0.84, 0], [1, 0.16], [0.66, 0.5], [1, 0.84], [0.84, 1], [0.5, 0.66], [0.16, 1], [0, 0.84], [0.34, 0.5], [0, 0.16])),
      shape("divide", "Divide", (w, h) => {
        const r = Math.min(w, h) * 0.11;
        return box(0, h * 0.41, w, h * 0.18) + ellipse(w / 2, r, r, r) + ellipse(w / 2, h - r, r, r);
      }),
      shape("equal", "Equal", (w, h) => box(0, h * 0.2, w, h * 0.2) + box(0, h * 0.6, w, h * 0.2)),
    ],
  },
  {
    title: "Stars & Callouts",
    shapes: [
      shape("star-4", "4-point star", star(4, 0.4)),
      shape("star-5", "5-point star", star(5, 0.4)),
      shape("star-6", "6-point star", star(6, 0.58)),
      shape("burst", "Burst", star(12, 0.72)),
      shape("callout", "Speech bubble", (w, h) => {
        const b = h * 0.75;
        const r = n(Math.min(w, b) * 0.18);
        return `M${r} 0H${n(w - r)}A${r} ${r} 0 0 1 ${n(w)} ${r}V${n(b - r)}A${r} ${r} 0 0 1 ${n(w - r)} ${n(b)}H${n(w * 0.45)}L${n(w * 0.22)} ${n(h)}V${n(b)}H${r}A${r} ${r} 0 0 1 0 ${n(b - r)}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
      }),
    ],
  },
];
