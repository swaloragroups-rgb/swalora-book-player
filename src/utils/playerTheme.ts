import { loadBookConfig } from "@/config/book.config";
import type { BookConfig } from "@/types/book.types";

const DEFAULT_COLORS = {
  themeBgColor: "#3ea3e0",
  themeColor: "#3369a9",
  themeColorActive: "#db6c11",
};

function isValidCssColor(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && CSS.supports("color", value.trim());
}

async function loadPlayerSettings(): Promise<Pick<BookConfig, "themeBgColor" | "themeColor" | "themeColorActive">> {
  try {
    const config = await loadBookConfig();
    return config;
  } catch {
    return {};
  }
}

function setVar(name: string, value: string) {
  document.documentElement.style.setProperty(name, value);
}

function applyTheme(settings: Pick<BookConfig, "themeBgColor" | "themeColor" | "themeColorActive">) {
  const bg = isValidCssColor(settings.themeBgColor) ? settings.themeBgColor.trim() : DEFAULT_COLORS.themeBgColor;
  const primary = isValidCssColor(settings.themeColor) ? settings.themeColor.trim() : DEFAULT_COLORS.themeColor;
  const active = isValidCssColor(settings.themeColorActive)
    ? settings.themeColorActive.trim()
    : DEFAULT_COLORS.themeColorActive;

  setVar("--theme-bgcolor", bg);
  setVar("--theme-color", primary);
  setVar("--theme-color-active", active);
  setVar("--theme-surface-bg", `color-mix(in srgb, ${bg} 12%, #f8fafc)`);
  setVar("--theme-bgcolor-strong", `color-mix(in srgb, ${bg} 78%, #0f172a)`);
  setVar("--theme-color-soft", `color-mix(in srgb, ${primary} 12%, #ffffff)`);
  setVar("--theme-color-contrast", `color-mix(in srgb, ${primary} 78%, #000000)`);
  setVar("--theme-active-soft", `color-mix(in srgb, ${active} 14%, #ffffff)`);
  setVar("--theme-active-strong", `color-mix(in srgb, ${active} 88%, #000000)`);

  setVar("--color-brand-50", "var(--theme-color-soft)");
  setVar("--color-brand-100", `color-mix(in srgb, ${primary} 18%, #ffffff)`);
  setVar("--color-brand-200", `color-mix(in srgb, ${primary} 30%, #ffffff)`);
  setVar("--color-brand-300", `color-mix(in srgb, ${primary} 44%, #ffffff)`);
  setVar("--color-brand-400", `color-mix(in srgb, ${primary} 70%, #ffffff)`);
  setVar("--color-brand-500", primary);
  setVar("--color-brand-600", "var(--theme-color-contrast)");
  setVar("--color-brand-700", `color-mix(in srgb, ${primary} 82%, #000000)`);
  setVar("--color-brand-800", `color-mix(in srgb, ${primary} 68%, #000000)`);
  setVar("--color-brand-900", `color-mix(in srgb, ${primary} 54%, #000000)`);
  setVar("--color-brand-950", `color-mix(in srgb, ${primary} 42%, #000000)`);
  setVar("--color-border-focus", primary);
}

export async function initPlayerTheme() {
  const settings = await loadPlayerSettings();
  applyTheme(settings);
}
