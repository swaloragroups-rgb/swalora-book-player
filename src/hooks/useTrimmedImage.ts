// ============================================
// useTrimmedImage — crop empty margins off a logo at runtime
// ============================================
// Client logos often ship with large transparent / white padding, which
// makes them look misaligned. This loads the image, finds the bounding box
// of the visible mark (ignoring transparent and near-white pixels) and
// returns a cropped data URL. Falls back to the original src on any error.
// ============================================

import { useEffect, useState } from "react";

const cache = new Map<string, string>();

function trim(img: HTMLImageElement): string | null {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3]!;
      if (a < 60) continue;
      if (data[i]! > 225 && data[i + 1]! > 225 && data[i + 2]! > 225) continue; // white padding / glow
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;

  // Keep a hair of breathing room so anti-aliased edges aren't clipped.
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.02);
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")!.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

export function useTrimmedImage(src: string): string {
  const [result, setResult] = useState(() => cache.get(src) ?? src);

  useEffect(() => {
    const cached = cache.get(src);
    if (cached) {
      setResult(cached);
      return;
    }
    let alive = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let trimmed: string | null = null;
      try {
        trimmed = trim(img);
      } catch {
        trimmed = null; // e.g. cross-origin canvas taint
      }
      const final = trimmed ?? src;
      cache.set(src, final);
      if (alive) setResult(final);
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);

  return result;
}
