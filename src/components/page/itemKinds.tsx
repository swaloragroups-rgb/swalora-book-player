// Icon and colour for each kind of page item. Icons: Lucide (ISC licence).
import { AudioLines, Clapperboard, ClipboardList, GalleryHorizontalEnd, Mic, MousePointerClick, PanelsTopLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { InteractiveItem } from "@/types/book.types";

export interface ItemKind {
  label: string;
  Icon: LucideIcon;
  color: string;
}

const KINDS: Record<string, ItemKind> = {
  video: { label: "Video", Icon: Clapperboard, color: "#c81e4a" },
  audio: { label: "Audio", Icon: AudioLines, color: "#0b7a4b" },
  quiz: { label: "Activity", Icon: ClipboardList, color: "#1d4ed8" },
  flashcard: { label: "Flashcards", Icon: GalleryHorizontalEnd, color: "#7c3aed" },
  hotspot: { label: "Hotspot", Icon: MousePointerClick, color: "#b45309" },
  speaking: { label: "Speaking", Icon: Mic, color: "#0e7490" },
  popup: { label: "Popup", Icon: PanelsTopLeft, color: "#475569" },
};

/** Older books name an icon file ("img/icons/flashCard.svg"), newer ones the kind. */
export function getItemKind(item: InteractiveItem): ItemKind {
  if (item.type === "video" || item.type === "audio") return KINDS[item.type]!;
  const icon = item.icon.toLowerCase();
  const key = /flashcard/.test(icon) ? "flashcard"
    : /personalhotspot|popup/.test(icon) ? "popup"
    : /hotspot/.test(icon) ? "hotspot"
    : /microphone|speaking/.test(icon) ? "speaking"
    : "quiz";
  return KINDS[key]!;
}
