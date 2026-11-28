import type { PageLinks } from "@/types/book.types";
import {
  fetchBookDataJson,
  getRuntimeBookPages,
  isFileProtocol,
  loadBookDataScript,
} from "@/utils/runtimeData";

let _pageLinks: PageLinks | null = null;

export async function loadPageLinks(): Promise<PageLinks> {
  if (_pageLinks) return _pageLinks;

  if (isFileProtocol()) {
    await loadBookDataScript("./data/pages.js");
    _pageLinks = getRuntimeBookPages<PageLinks>();
  } else {
    _pageLinks = await fetchBookDataJson<PageLinks>("./data/pages.json", "pages.json");
  }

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
