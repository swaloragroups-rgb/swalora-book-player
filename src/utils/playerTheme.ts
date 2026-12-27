import type { BookConfig } from "@/types/book.types";

function setVar(name: string, value: string) {
  document.documentElement.style.setProperty(name, value);
}

/** Paints the player in the colours of data/config.json. */
export function initPlayerTheme({ themeBgColor: bg, themeColor: primary, themeColorActive: accent }: BookConfig) {
  setVar("--theme-bgcolor", bg);
  setVar("--theme-color", primary);
  setVar("--theme-color-active", accent);
  setVar("--color-brand-100", `color-mix(in srgb, ${primary} 18%, #ffffff)`);
  setVar("--color-brand-200", `color-mix(in srgb, ${primary} 30%, #ffffff)`);
  setVar("--color-brand-400", `color-mix(in srgb, ${primary} 70%, #ffffff)`);
  setVar("--color-brand-50", "var(--theme-color-soft)");
  setVar("--color-brand-500", primary);
  setVar("--color-brand-600", "var(--theme-color-contrast)");
  setVar("--color-brand-700", `color-mix(in srgb, ${primary} 82%, #000000)`);
  setVar("--color-border-focus", primary);
}
