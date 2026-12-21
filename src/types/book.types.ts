// ============================================
// Book Types — Core domain types for the e-book reader
// ============================================

export interface BookConfig {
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
