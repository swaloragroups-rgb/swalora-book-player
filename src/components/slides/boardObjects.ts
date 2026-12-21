// Fabric objects used by the Slide Board. The classes are registered with
// Fabric so slides survive undo/redo, slide switching and PDF export.

import { cache, classRegistry, controlsUtils, FabricImage, IText, Path, Point, Polyline, Textbox } from "fabric";
import type { FabricObject, XY } from "fabric";
import type { LineHeads, LineKind, ShapeDef } from "./boardShapes";

export const BOARD_W = 1280;
export const BOARD_H = 720;
export const STROKE_WIDTH = 4;
export const FONTS = ["Inter", "Poppins", "Roboto", "Merriweather", "Mukta", "Caveat", "Arial", "Georgia", "Times New Roman", "Courier New"];

export interface BoardStyle {
  color: string;
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
}

/** A closed shape from the picker. */
export class BoardShape extends Path {
  static type = "BoardShape";
}

function bezierPoint(a: Point, c1: Point, c2: Point, b: Point, t: number) {
  const u = 1 - t;
  const at = (axis: "x" | "y") =>
    u ** 3 * a[axis] + 3 * u * u * t * c1[axis] + 3 * u * t * t * c2[axis] + t ** 3 * b[axis];
  return new Point(at("x"), at("y"));
}

/** A line, connector or arrow defined by two draggable end points. */
export class BoardLine extends Polyline {
  static type = "BoardLine";
  static customProperties = ["lineKind", "heads"];

  declare lineKind: LineKind;
  declare heads: LineHeads;

  constructor(points: XY[] = [], options: Record<string, unknown> = {}) {
    // Copy the points: dragging an end mutates them, and undo history shares the source array.
    super(points.map(({ x, y }) => ({ x, y })), options);
    this.controls = controlsUtils.createPolyControls(2);
    this.hasBorders = false;
    // Arrow heads can stick out of the bounding box, which a cache would clip.
    this.objectCaching = false;
  }

  _render(ctx: CanvasRenderingContext2D) {
    const [p, q] = this.points;
    if (!p || !q) return;
    const a = new Point(p).subtract(this.pathOffset);
    const b = new Point(q).subtract(this.pathOffset);
    const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    const mid = a.add(b).scalarDivide(2);
    // The points next to each end; they also give the direction of the arrow heads.
    const straight = this.lineKind === "straight";
    const c1 = straight ? b : horizontal ? new Point(mid.x, a.y) : new Point(a.x, mid.y);
    const c2 = straight ? a : horizontal ? new Point(mid.x, b.y) : new Point(b.x, mid.y);

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    if (this.lineKind === "elbow") {
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(b.x, b.y);
    } else if (this.lineKind === "curve") {
      ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.x, b.y);
    } else {
      ctx.lineTo(b.x, b.y);
    }
    // On a curve the head follows a point slightly before the tip; the exact tangent looks bent.
    const curved = this.lineKind === "curve";
    if (this.heads !== "none") this.drawHead(ctx, curved ? bezierPoint(a, c1, c2, b, 0.8) : c2, b);
    if (this.heads === "both") this.drawHead(ctx, curved ? bezierPoint(a, c1, c2, b, 0.2) : c1, a);
    this._renderStroke(ctx);
  }

  private drawHead(ctx: CanvasRenderingContext2D, from: Point, tip: Point) {
    const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
    const size = 10 + this.strokeWidth * 2.5;
    for (const side of [-0.5, 0.5]) {
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - size * Math.cos(angle + side), tip.y - size * Math.sin(angle + side));
    }
  }
}

classRegistry.setClass(BoardShape);
classRegistry.setClass(BoardLine);

/** Builds the shape that a drag from `start` to `end` describes. */
export function buildShape(def: ShapeDef, start: XY, end: XY, color: string, constrain: boolean, strokeWidth = STROKE_WIDTH): FabricObject {
  let dx = end.x - start.x;
  let dy = end.y - start.y;
  const common = {
    stroke: color,
    strokeWidth,
    strokeUniform: true,
    strokeLineCap: "round" as const,
    strokeLineJoin: "round" as const,
  };

  if (def.type === "line") {
    if (constrain) {
      const step = Math.PI / 4;
      const angle = Math.round(Math.atan2(dy, dx) / step) * step;
      const length = Math.hypot(dx, dy);
      dx = Math.cos(angle) * length;
      dy = Math.sin(angle) * length;
    }
    return new BoardLine([start, { x: start.x + dx, y: start.y + dy }], {
      ...common,
      fill: null,
      lineKind: def.line,
      heads: def.heads,
    });
  }

  if (constrain) {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    dx = dx < 0 ? -side : side;
    dy = dy < 0 ? -side : side;
  }
  const object = new BoardShape(def.path(Math.max(Math.abs(dx), 4), Math.max(Math.abs(dy), 4)), {
    ...common,
    fill: null,
  });
  object.setPositionByOrigin(
    new Point(Math.min(start.x, start.x + dx), Math.min(start.y, start.y + dy)).add(object.pathOffset),
    "center",
    "center",
  );
  return object;
}

export function buildText(at: XY, width: number, style: BoardStyle, centered = false): Textbox {
  return new Textbox("", {
    left: at.x,
    top: at.y,
    originX: centered ? "center" : "left",
    originY: centered ? "center" : "top",
    textAlign: centered ? "center" : "left",
    width,
    fill: style.color,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fontFamily: style.fontFamily,
  });
}

/** Interaction settings that Fabric does not serialise; applied whenever an object lands on the board. */
export function decorate(object: FabricObject) {
  object.set({
    borderColor: "#2563eb",
    cornerColor: "#ffffff",
    cornerStrokeColor: "#2563eb",
    cornerStyle: "circle",
    cornerSize: 11,
    touchCornerSize: 28,
    transparentCorners: false,
  });
  // Lines and pen strokes have large, mostly empty boxes: pick them by their ink only.
  if (object instanceof BoardLine || (object instanceof Path && !(object instanceof BoardShape))) {
    object.perPixelTargetFind = true;
  }
}

/** Applies toolbar style changes to an object already on the board. */
export function applyStyle(object: FabricObject, change: Partial<BoardStyle>) {
  if (object instanceof IText) {
    if (change.color) object.set("fill", change.color);
    if (change.fontWeight) object.set("fontWeight", change.fontWeight);
    if (change.fontFamily) object.set("fontFamily", change.fontFamily);
    if (change.fontSize) {
      object.set({ fontSize: change.fontSize, width: object.width * object.scaleX, scaleX: 1, scaleY: 1 });
    }
  } else if (!(object instanceof FabricImage)) {
    if (change.color) object.set("stroke", change.color);
  }
  object.setCoords();
}

/** The toolbar values that describe an existing object. */
export function readStyle(object: FabricObject): Partial<BoardStyle> {
  if (object instanceof IText) {
    return {
      color: String(object.fill),
      fontSize: Math.round(object.fontSize * object.scaleX),
      fontWeight: Number(object.fontWeight) || 400,
      fontFamily: object.fontFamily,
    };
  }
  if (object instanceof FabricImage || !object.stroke) return {};
  return { color: String(object.stroke) };
}

/** Text drawn before its web font arrived has fallback metrics; measure it again. */
export function remeasureText(objects: FabricObject[]) {
  cache.clearFontCache();
  for (const object of objects) {
    if (!(object instanceof IText)) continue;
    object.initDimensions();
    object.set("dirty", true);
    object.setCoords();
  }
}

/** Reads an image file, shrinking very large photos so slides stay light. */
export async function loadImage(file: File): Promise<FabricImage> {
  const url = URL.createObjectURL(file);
  try {
    const element = new Image();
    element.src = url;
    await element.decode();
    const w = element.naturalWidth || 600;
    const h = element.naturalHeight || 400;
    const ratio = Math.min(1, 1600 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.getContext("2d")!.drawImage(element, 0, 0, canvas.width, canvas.height);
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
    const image = await FabricImage.fromURL(canvas.toDataURL(type, 0.9));
    image.scale(Math.min(1, (BOARD_W * 0.5) / canvas.width, (BOARD_H * 0.6) / canvas.height));
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
