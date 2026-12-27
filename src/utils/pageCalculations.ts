import { getBookConfig } from "@/config/book.config";
import { bookUrl } from "@/config/paths";

export function clampPage(page: number, totalPages: number): number {
  return Math.max(1, Math.min(page, totalPages));
}

/**
 * First page of the double-page spread that contains `page`.
 * The cover stands alone, then spreads are [2, 3], [4, 5], …
 */
export function getSpreadStart(page: number): number {
  return page > 1 && page % 2 === 1 ? page - 1 : page;
}

/** Pages on screen: one, or both pages of the spread. */
export function getVisiblePages(page: number, viewMode: "single" | "double", totalPages: number): number[] {
  if (viewMode === "single") return [page];
  const start = getSpreadStart(page);
  if (start === 1 || start >= totalPages) return [start];
  return [start, start + 1];
}

export function getPageImagePath(pageNum: number): string {
  return bookUrl(`resources/book/page_${pageNum}.${getBookConfig().pageExt}`);
}

/** Parse a size like "1024x720". */
export function parseSize(size: string): { width: number; height: number } {
  const [w, h] = size.split("x").map(Number);
  return { width: w || 1024, height: h || 720 };
}
