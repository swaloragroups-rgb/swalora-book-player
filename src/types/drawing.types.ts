// ============================================
// Drawing Types — Canvas and drawing tool types
// ============================================

export type DrawingTool = "none" | "highlighter";

export interface CanvasState {
  pageNum: number;
  data: string;   // Fabric.js JSON string
}

export interface DrawingPreset {
  name: string;
  color: string;
  width: number;
  opacity: number;
}

/** Colours are "#rrggbbaa"; 66 is 40% opacity, so the text stays readable. */
export const HIGHLIGHTER_PRESETS: DrawingPreset[] = [
  { name: "Yellow", color: "#facc1566", width: 20, opacity: 0.4 },
  { name: "Green", color: "#4ade8066", width: 20, opacity: 0.4 },
  { name: "Pink", color: "#f472b666", width: 20, opacity: 0.4 },
  { name: "Blue", color: "#60a5fa66", width: 20, opacity: 0.4 },
];
