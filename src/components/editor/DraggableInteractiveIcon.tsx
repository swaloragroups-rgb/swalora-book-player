// ============================================
// DraggableInteractiveIcon — For Edit Mode
// ============================================
import { useState, useRef } from "react";
import { motion, useMotionValue } from "framer-motion";
import type { EditorItem } from "@/store/useEditorStore";
import { useEditorStore } from "@/store/useEditorStore";

const ICON_SRC_MAP: Record<string, string> = {
  interactivity: "./img/icons/interactivities.svg",
  video: "./img/icons/video.svg",
  audio: "./img/icons/audio.svg",
};

interface DraggableInteractiveIconProps {
  item: EditorItem;
  pageNum: string;
  orderIndex: number;
}

export default function DraggableInteractiveIcon({
  item,
  pageNum,
  orderIndex,
}: DraggableInteractiveIconProps) {
  const [hovered, setHovered] = useState(false);
  const containerRef = useRef<HTMLButtonElement>(null);
  
  const updateItemPosition = useEditorStore((s) => s.updateItemPosition);
  const selectItem = useEditorStore((s) => s.selectItem);
  const selectedItemId = useEditorStore((s) => s.selectedItemId);
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const isSelected = selectedItemId === item._editorId;

  const iconSrc =
    ICON_SRC_MAP[item.icon] ||
    (item.icon.includes("/") ? item.icon : ICON_SRC_MAP.interactivity);
  const iconTooltip = `intractivity 1.${orderIndex}`;

  return (
    <motion.button
      ref={containerRef}
      drag
      dragMomentum={false}
      onDragEnd={() => {
        // Calculate new percentage based on the parent element's dimensions
        const parent = containerRef.current?.parentElement;
        if (!parent || !containerRef.current) return;
        
        const parentRect = parent.getBoundingClientRect();
        const elementRect = containerRef.current.getBoundingClientRect();
        
        // Calculate position relative to parent
        const xPixels = elementRect.left - parentRect.left;
        const yPixels = elementRect.top - parentRect.top;
        
        // Convert to percentage
        const xPercent = (xPixels / parentRect.width) * 100;
        const yPercent = (yPixels / parentRect.height) * 100;
        
        // Update the state with the new layout position
        updateItemPosition(pageNum, item._editorId, xPercent, yPercent);
        
        // Reset the drag transform so it doesn't double up with the new layout position
        x.set(0);
        y.set(0);
      }}
      onClick={(e) => {
        e.stopPropagation();
        selectItem(pageNum, item._editorId);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="absolute z-40 flex items-center justify-center cursor-move pointer-events-auto"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        x,
        y,
        width: 32,
        height: 32,
        padding: 4,
        filter: hovered || isSelected
          ? "brightness(0.6) sepia(1) saturate(5) hue-rotate(10deg) drop-shadow(0 0 6px rgba(255,200,0,0.6))"
          : "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
        outline: isSelected ? "2px solid #f59e0b" : "none",
        outlineOffset: 2,
        borderRadius: "50%",
      }}
      title={iconTooltip}
      aria-label={iconTooltip}
    >
      <img
        src={iconSrc}
        alt={iconTooltip}
        className="w-full h-full object-contain pointer-events-none"
        draggable={false}
      />
    </motion.button>
  );
}
