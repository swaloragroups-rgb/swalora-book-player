// Colour swatch that opens a design-tool style picker: colour area, hue and
// opacity sliders, eyedropper, Hex/RGB fields, and the colours already in use.

import { useEffect, useRef, useState } from "react";
import { HexAlphaColorPicker, HexColorInput, HexColorPicker } from "react-colorful";
import { ChevronDown, Pipette, X } from "lucide-react";
import { useKeepOnScreen } from "./useFloatingWindow";
import NumberField from "./NumberField";
import { joinColor, splitColor } from "./boardColor";

declare global {
  interface Window {
    /** Chromium only. */
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

interface Props {
  label: string;
  color: string;
  onChange: (color: string) => void;
  presets: string[];
  /** Colours used on the current slide. */
  pageColors: string[];
  /** Offer an opacity control. */
  alpha?: boolean;
}

const FIELD = "rounded-md bg-slate-100 px-2 py-1.5 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500";

export default function BoardColorPicker({ label, color, onChange, presets, pageColors, alpha = false }: Props) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<"hex" | "rgb">("hex");
  const [source, setSource] = useState<"page" | "presets">(alpha ? "page" : "presets");
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  useKeepOnScreen(popoverRef, open);
  const { hex, opacity } = splitColor(color);
  const rgb = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [open]);

  const setHex = (value: string) => onChange(joinColor(value, opacity));
  const pickFromScreen = async () => {
    try {
      setHex((await new window.EyeDropper!().open()).sRGBHex);
    } catch {
      // The user cancelled with Escape.
    }
  };

  const Picker = alpha ? HexAlphaColorPicker : HexColorPicker;
  const swatches = source === "page" ? pageColors : presets;

  return (
    <div
      ref={rootRef}
      data-own-keys
      className="relative"
      onKeyDown={(event) => {
        // The reader behind the board must not react to arrow keys or Escape used here.
        event.stopPropagation();
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1.5 rounded-md border border-slate-300 py-1 pl-1 pr-1.5 hover:bg-slate-50"
      >
        <Swatch color={color} />
        <ChevronDown size={12} />
      </button>

      {open && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`${label} picker`}
          className="absolute left-0 top-full z-20 mt-2 max-h-[calc(100vh-130px)] w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:mx-auto"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
            <span className="text-sm font-semibold text-slate-800">{label}</span>
            <button type="button" aria-label="Close picker" onClick={() => setOpen(false)} className="rounded p-1 text-slate-600 hover:bg-slate-100"><X size={16} /></button>
          </div>

          <div className="relative p-4">
            <Picker color={color} onChange={onChange} className={`board-picker ${window.EyeDropper ? "has-dropper" : ""}`} />
            {window.EyeDropper && (
              <button
                type="button"
                title="Pick a colour from the screen"
                aria-label="Pick a colour from the screen"
                onClick={pickFromScreen}
                className={`absolute left-3 rounded p-1.5 text-slate-700 hover:bg-slate-100 ${alpha ? "bottom-[68px]" : "bottom-[55px]"}`}
              >
                <Pipette size={16} />
              </button>
            )}

            <div className="mt-3 flex items-center gap-1.5">
              <select
                aria-label="Colour format"
                value={format}
                onChange={(event) => setFormat(event.target.value as "hex" | "rgb")}
                className="rounded-md border border-slate-300 bg-white px-1 py-1.5 text-xs"
              >
                <option value="hex">Hex</option>
                <option value="rgb">RGB</option>
              </select>
              {format === "hex" ? (
                <HexColorInput aria-label="Hex colour" color={hex} onChange={setHex} className={`${FIELD} min-w-0 flex-1 uppercase`} />
              ) : (
                rgb.map((channel, index) => (
                  <NumberField
                    key={index}
                    label={["Red", "Green", "Blue"][index]!}
                    min={0}
                    max={255}
                    value={channel}
                    spinner={false}
                    onChange={(value) =>
                      setHex(`#${rgb.map((old, i) => (i === index ? value : old).toString(16).padStart(2, "0")).join("")}`)
                    }
                    className={`${FIELD} min-w-0 flex-1 !px-1 text-center`}
                  />
                ))
              )}
              {alpha && (
                <span className="flex items-center gap-0.5 text-xs text-slate-500">
                  <NumberField label="Opacity" min={0} max={100} value={opacity} spinner={false} onChange={(value) => onChange(joinColor(hex, value))} className={`${FIELD} w-10 !px-1 text-center`} />%
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 p-4">
            <select
              aria-label="Colour list"
              value={source}
              onChange={(event) => setSource(event.target.value as "page" | "presets")}
              className="mb-2.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
            >
              <option value="page">On this page</option>
              <option value="presets">Default colours</option>
            </select>
            <div className="flex flex-wrap gap-2">
              {swatches.map((item) => (
                <button key={item} type="button" title={item} aria-label={`Use ${item}`} onClick={() => onChange(item)} className={`rounded ${item === color ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}>
                  <Swatch color={item} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Swatch({ color }: { color: string }) {
  return (
    <span className="board-checker block h-5 w-5 overflow-hidden rounded border border-slate-300">
      <span className="block h-full w-full" style={{ backgroundColor: color }} />
    </span>
  );
}
