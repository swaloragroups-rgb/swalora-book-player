// Board colours are "#rrggbb", or "#rrggbbaa" when they are not fully opaque.

export const DARK_INK = "#111827";
export const LIGHT_INK = "#ffffff";

/** Splits a colour into its opaque part and an opacity of 0–100. */
export function splitColor(color: string) {
  return {
    hex: color.slice(0, 7),
    opacity: color.length === 9 ? Math.round((parseInt(color.slice(7), 16) / 255) * 100) : 100,
  };
}

export function joinColor(value: string, opacity: number) {
  // Expand shorthand such as #abc.
  const hex = value.length < 7 ? `#${[...value.slice(1, 4)].map((digit) => digit + digit).join("")}` : value.slice(0, 7);
  const alpha = opacity >= 100 ? "" : Math.round((opacity / 100) * 255).toString(16).padStart(2, "0");
  return (hex + alpha).toLowerCase();
}

/** The default ink that stays readable on the given board colour. */
export function inkFor(background: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(background.slice(at, at + 2), 16)) as [number, number, number];
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? DARK_INK : LIGHT_INK;
}
