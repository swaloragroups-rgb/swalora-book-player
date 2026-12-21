// ============================================
// Book Configuration — Dynamic loader
// ============================================
// Loads config from public/data/config.json at runtime.
// This makes the player grade-agnostic — swap the JSON
// file to support any book/grade.
// ============================================
import type { BookConfig } from "@/types/book.types";
import {
  fetchBookDataJson,
} from "@/utils/runtimeData";

let _config: BookConfig | null = null;

type RawBookConfig = {
  subject?: string;
  class?: string;
  id?: string;
  totalPages?: number;
  bookWidth?: number;
  bookHeight?: number;
  pageExt?: "webp" | "png" | "jpg";
  bookCode?: string;
  numberOfPages?: number;
  title?: string;
  themeBgColor?: string;
  themeColor?: string;
  themeColorActive?: string;
  publisherName1?: string;
  publisherName2?: string;
  publisherSlogan?: string;
};

/**
 * Load book configuration from the external JSON file.
 * Must be called once at app startup before any component renders.
 */
export async function loadBookConfig(): Promise<BookConfig> {
  if (_config) return _config;

  let rawConfig: RawBookConfig;
  rawConfig = await fetchBookDataJson<RawBookConfig>("./data/config.json", "config.json");

  _config = {
    subject: rawConfig.subject ?? rawConfig.title ?? rawConfig.bookCode ?? "",
    class: rawConfig.class ?? rawConfig.title ?? "",
    id: rawConfig.id ?? rawConfig.bookCode ?? "",
    totalPages: rawConfig.totalPages ?? rawConfig.numberOfPages ?? 1,
    bookWidth: rawConfig.bookWidth ?? 1024,
    bookHeight: rawConfig.bookHeight ?? 720,
    pageExt: rawConfig.pageExt ?? "webp",
    themeBgColor: rawConfig.themeBgColor,
    themeColor: rawConfig.themeColor,
    themeColorActive: rawConfig.themeColorActive,
    publisherName1: rawConfig.publisherName1,
    publisherName2: rawConfig.publisherName2,
    publisherSlogan: rawConfig.publisherSlogan,
  };

  return _config;
}

export function getBookConfig(): BookConfig {
  if (!_config) {
    throw new Error("Book config not loaded yet. Call loadBookConfig() first.");
  }
  return _config;
}
