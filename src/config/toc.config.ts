import type { TOCEntry } from "@/types/book.types";
import {
  fetchBookDataJson,
  getRuntimeBookToc,
  isFileProtocol,
  loadBookDataScript,
} from "@/utils/runtimeData";

export interface FullTOCData {
  toc: TOCEntry[];
  mediaToc?: any[];
  interactiveToc?: any[];
}

let _tocData: FullTOCData | null = null;

function normalizeTocData(data: FullTOCData | null | undefined): FullTOCData {
  return {
    toc: data?.toc ?? [],
    mediaToc: data?.mediaToc ?? [],
    interactiveToc: data?.interactiveToc ?? [],
  };
}

export async function loadTocData(): Promise<FullTOCData> {
  if (_tocData) return _tocData;

  if (isFileProtocol()) {
    await loadBookDataScript("./data/toc.js");
    _tocData = normalizeTocData(getRuntimeBookToc<FullTOCData>());
  } else {
    _tocData = normalizeTocData(
      await fetchBookDataJson<FullTOCData>("./data/toc.json", "toc.json"),
    );
  }

  return _tocData;
}

export function getTocData(): FullTOCData {
  if (!_tocData) {
    throw new Error("TOC data not loaded yet. Call loadTocData() first.");
  }
  return normalizeTocData(_tocData);
}

export function setTocData(data: FullTOCData): FullTOCData {
  _tocData = normalizeTocData(data);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("book-toc-updated", { detail: _tocData }));
  }
  return _tocData;
}

export function invalidateTocData(): void {
  _tocData = null;
}
