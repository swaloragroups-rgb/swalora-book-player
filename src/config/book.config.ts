// ============================================
// Book Configuration — loads data/config.json
// ============================================
import type { BookConfig, BookLanguage } from "@/types/book.types";
import { fetchBookDataJson } from "@/utils/runtimeData";
import { bookUrl } from "./paths";

let _config: BookConfig | null = null;

type RawBookConfig = Partial<Omit<BookConfig, "language">> & {
  language?: string; // "english" (default), "hindi" or "sanskrit"
  // Names used by older books
  bookCode?: string;
  numberOfPages?: number;
  title?: string;
};

function parseLanguage(value: string | undefined): BookLanguage {
  const v = (value ?? "").trim().toLowerCase();
  if (v.startsWith("hi")) return "hindi";
  if (v.startsWith("sa")) return "sanskrit";
  return "english";
}

const color = (value: string | undefined, fallback: string) =>
  value && CSS.supports("color", value.trim()) ? value.trim() : fallback;

export async function loadBookConfig(): Promise<BookConfig> {
  if (_config) return _config;
  const raw = await fetchBookDataJson<RawBookConfig>(bookUrl("data/config.json"), "config.json");
  _config = {
    language: parseLanguage(raw.language),
    subject: raw.subject ?? raw.title ?? raw.bookCode ?? "",
    class: raw.class ?? raw.title ?? "",
    id: String(raw.id || raw.bookCode || location.pathname), // keeps the notes of two books apart
    totalPages: Number(raw.totalPages ?? raw.numberOfPages) || 1,
    bookWidth: Number(raw.bookWidth) || 1024,
    bookHeight: Number(raw.bookHeight) || 720,
    pageExt: (raw.pageExt?.replace(".", "") || "webp") as BookConfig["pageExt"],
    themeBgColor: color(raw.themeBgColor, "#64748b"),
    themeColor: color(raw.themeColor, "#1e4a8a"),
    themeColorActive: color(raw.themeColorActive, "#b45309"),
    publisherName1: raw.publisherName1 ?? "",
    publisherName2: raw.publisherName2 ?? "",
    publisherSlogan: raw.publisherSlogan ?? "",
  };
  return _config;
}

export function getBookConfig(): BookConfig {
  if (!_config) throw new Error("Book config not loaded yet. Call loadBookConfig() first.");
  return _config;
}
