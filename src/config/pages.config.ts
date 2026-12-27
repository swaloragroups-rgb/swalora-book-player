// ============================================
// pages.json — icons of every page
// ============================================
// { "19": { "items": [ … ] } }; older books: { "19": [ … ] }. Both are read.
// ============================================
import type { InteractiveItem, PageData } from "@/types/book.types";
import { fetchBookDataJson } from "@/utils/runtimeData";
import { bookUrl } from "./paths";

type RawPages = Record<string, InteractiveItem[] | Partial<PageData>>;

let _pages: Record<string, PageData> | null = null;

/** One careless entry must not stop the whole book. */
const complete = (item: InteractiveItem): InteractiveItem => ({
  ...item,
  type: item.type ?? (/\.(mp4|webm)$/i.test(item.link) ? "video" : /\.(mp3|m4a|ogg|wav)$/i.test(item.link) ? "audio" : "iframe"),
  x: item.x ?? "0",
  y: item.y ?? "0",
  icon: item.icon ?? "",
  size: item.size ?? "",
  title: item.title ?? "Open",
});

export async function loadPageLinks(): Promise<Record<string, PageData>> {
  if (_pages) return _pages;
  const raw = await fetchBookDataJson<RawPages>(bookUrl("data/pages.json"), "pages.json", {});
  _pages = {};
  for (const [page, data] of Object.entries(raw)) {
    const items = Array.isArray(data) ? data : (data?.items ?? []);
    _pages[page] = { items: items.filter((item) => item?.link).map(complete) };
  }
  return _pages;
}

export function getAllPages(): Record<string, PageData> {
  return _pages ?? {};
}

export function getPageItems(page: number): InteractiveItem[] {
  return _pages?.[String(page)]?.items ?? [];
}
