import type { TOCEntry } from "@/types/book.types";
import { fetchBookDataJson } from "@/utils/runtimeData";
import { bookUrl } from "./paths";

export interface FullTOCData {
  toc: TOCEntry[];
}

let _tocData: FullTOCData | null = null;

export async function loadTocData(): Promise<FullTOCData> {
  if (_tocData) return _tocData;
  const data = await fetchBookDataJson<Partial<FullTOCData>>(bookUrl("data/toc.json"), "toc.json", {});
  _tocData = { toc: data?.toc ?? [] };
  return _tocData;
}

export function getTocData(): FullTOCData {
  return _tocData ?? { toc: [] };
}
