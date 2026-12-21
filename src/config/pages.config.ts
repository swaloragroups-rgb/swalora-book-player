import type { PageLinks } from "@/types/book.types";
import {
  fetchBookDataJson,
} from "@/utils/runtimeData";

let _pageLinks: PageLinks | null = null;

export async function loadPageLinks(): Promise<PageLinks> {
  if (_pageLinks) return _pageLinks;

  _pageLinks = await fetchBookDataJson<PageLinks>("./data/pages.json", "pages.json");

  return _pageLinks;
}

export function getPageLinks(): PageLinks {
  if (!_pageLinks) {
    throw new Error(
      "Page links not loaded yet. Call loadPageLinks() first."
    );
  }
  return _pageLinks;
}
