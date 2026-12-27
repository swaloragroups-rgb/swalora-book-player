/** Language the book is written in (exercise rules and voice follow it). */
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
  themeBgColor: string;
  themeColor: string;
  themeColorActive: string;
  publisherName1: string;
  publisherName2: string;
  publisherSlogan: string;
}

export interface TOCEntry {
  title: string;
  page: number;
  isUnitHeader?: boolean;
  /** Optional: last page to read aloud. Found from the page text when missing. */
  readUntil?: number;
}

export interface InteractiveItem {
  /** Used in QR links: #/page/19?open=quiz-2 */
  id?: string;
  x: string; // percentage from left
  y: string; // percentage from top
  title: string;
  icon: string;
  link: string;
  type: "iframe" | "video" | "audio";
  size: string; // "1024x720"
  /** The activity has its own program instead of the shared one. */
  standalone?: boolean;
}

export interface PageData {
  items: InteractiveItem[];
}
