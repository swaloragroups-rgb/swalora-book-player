import type { SyntheticEvent } from "react";
import { getPageItems } from "@/config/pages.config";
import { useUIStore } from "@/store/useUIStore";
import { getItemKind } from "./itemKinds";

const stop = (e: SyntheticEvent) => e.stopPropagation();

/** Buttons for the activities, videos and audio of a page. */
export default function IconLayer({ pageNum, pageWidth }: { pageNum: number; pageWidth: number }) {
  const setUI = useUIStore((s) => s.set);
  const items = getPageItems(pageNum);
  if (!items.length) return null;
  // 44px to touch; the coloured disc shrinks a little on small pages.
  const disc = Math.round(Math.max(30, Math.min(40, pageWidth * 0.07), pageWidth * 0.045));
  const touch = Math.max(44, disc + 4);

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {items.map((item, i) => {
        const { Icon, color } = getItemKind(item);
        return (
          <button
            key={item.id ?? i}
            type="button"
            title={item.title}
            aria-label={item.title}
            className="group pointer-events-auto absolute flex items-center justify-center rounded-full"
            // Never over the edge of the page, whatever the position says.
            style={{ width: touch, height: touch, left: `clamp(0px, ${item.x}%, calc(100% - ${touch}px))`, top: `clamp(0px, ${item.y}%, calc(100% - ${touch}px))` }}
            onClick={(e) => {
              e.stopPropagation();
              setUI({ openItem: { item, rect: e.currentTarget.getBoundingClientRect() } });
            }}
            onPointerDown={stop}
            onTouchStart={stop}
          >
            <span
              className="flex items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform duration-150 group-hover:scale-110 group-active:scale-95"
              style={{ background: color, width: disc, height: disc }}
            >
              <Icon size={disc * 0.52} strokeWidth={2.2} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
