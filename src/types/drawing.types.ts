export type DrawingTool = "none" | "highlighter" | "pen" | "eraser";

/**
 * One line drawn on a page. Units are 1/1000 of the page WIDTH in both
 * directions, so a line stays on its word at any screen size or zoom.
 */
export interface Stroke {
  tool: "highlighter" | "pen";
  color: string; // "#rrggbbaa"
  width: number;
  /** SVG path */
  d: string;
}

export const HIGHLIGHTER_WIDTH = 34;
export const PEN_WIDTHS = [3, 6, 11];

/** 66 is 40% opacity, so the text stays readable. */
export const HIGHLIGHT_COLORS = [
  { name: "Yellow", color: "#facc1566" },
  { name: "Green", color: "#4ade8066" },
  { name: "Pink", color: "#f472b666" },
  { name: "Blue", color: "#60a5fa66" },
];

export const PEN_COLORS = [
  { name: "Red", color: "#dc2626ff" },
  { name: "Blue", color: "#1d4ed8ff" },
  { name: "Black", color: "#111827ff" },
  { name: "Green", color: "#15803dff" },
];
