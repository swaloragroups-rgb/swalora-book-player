// ============================================
// Book Types — Core domain types for the e-book reader
// ============================================

/** Language the book is written in (scan, exercise rules and voice follow it). */
export type BookLanguage = "english" | "hindi" | "sanskrit";

export interface BookConfig {
  language: BookLanguage;
  subject: string;
  class: string;
  id: string;
  totalPages: number;
  bookWidth: number;
  bookHeight: number;
  pageExt: "webp" | "png" | "jpg";
  themeBgColor?: string;
  themeColor?: string;
  themeColorActive?: string;
  publisherName1?: string;
  publisherName2?: string;
  publisherSlogan?: string;
}

export interface TOCEntry {
  title: string;
  page: number;
  unit?: number;
  isUnitHeader?: boolean;
  /** Optional: last page to read aloud. Found by scanning when missing. */
  readUntil?: number;
}

export interface InteractiveItem {
  id?: string | number;
  x: string;       // percentage from left
  y: string;       // percentage from top
  width?: string;
  height?: string;
  title: string;
  tooltip?: string; // Optional custom tooltip text shown on hover (overrides title)
  activityKind?: string;
  icon: string;    // Lucide icon name
  link: string;
  type: "iframe" | "video" | "audio";
  size: string;    // "1024x720"
}

export type PageLinks = Record<string, InteractiveItem[]>;
