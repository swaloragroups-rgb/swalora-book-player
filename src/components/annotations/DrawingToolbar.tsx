// ============================================
// DrawingToolbar — Sliding side panel with drawing tools
// ============================================
// Opens from the left when the highlighter is activated.
// Styled like the whiteboard, and uses the same colour picker.
// ============================================

import { motion, AnimatePresence } from "framer-motion";
import { X, Highlighter, Undo2, Trash2, ChevronDown } from "lucide-react";
import { useState, useCallback, useMemo } from "react";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useBookStore } from "@/store/useBookStore";
import { useResponsive } from "@/hooks/useResponsive";
import { HIGHLIGHTER_PRESETS } from "@/types/drawing.types";
import { Canvas as FabricCanvas, Color } from "fabric";
import BoardColorPicker from "@/components/slides/BoardColorPicker";

const HIGHLIGHT_COLORS = HIGHLIGHTER_PRESETS.map((p) => p.color);

export default function DrawingToolbar() {
  const {
    activeTool,
    setTool,
    highlightColor,
    setHighlightColor,
    isToolbarOpen,
    toggleToolbar,
    saveCanvas,
    clearCanvas,
    canvasData,
  } = useDrawingStore();

  const { currentPage, setPage, viewMode, totalPages } = useBookStore();
  const { isMobile } = useResponsive();
  const [showConfirm, setShowConfirm] = useState(false);

  const isOpen = isToolbarOpen && activeTool !== "none";

  // Pages that have annotations
  const annotatedPages = useMemo(() => {
    return Object.keys(canvasData)
      .map(Number)
      .filter((p) => {
        const data = canvasData[p];
        if (!data) return false;
        try {
          const parsed = JSON.parse(data);
          return parsed.objects && parsed.objects.length > 0;
        } catch {
          return false;
        }
      })
      .sort((a, b) => a - b);
  }, [canvasData]);

  // In double mode the right page is currentPage + 1, except beside the cover
  const rightPage =
    viewMode === "double" && currentPage > 1 && currentPage + 1 <= totalPages
      ? currentPage + 1
      : null;

  const leftHasMarks = annotatedPages.includes(currentPage);
  const rightHasMarks = rightPage ? annotatedPages.includes(rightPage) : false;
  const hasMarks = leftHasMarks || rightHasMarks;

  // Colours already used on the visible pages, for the picker's list
  const usedColors = useMemo(() => {
    const colors = new Set([highlightColor]);
    for (const page of [currentPage, rightPage]) {
      const json = page && canvasData[page];
      if (!json) continue;
      try {
        for (const { stroke } of JSON.parse(json).objects ?? []) {
          if (typeof stroke === "string") {
            colors.add(`#${new Color(stroke).toHexa().toLowerCase()}`);
          }
        }
      } catch {
        // Ignore corrupted saved data
      }
    }
    return [...colors];
  }, [canvasData, currentPage, rightPage, highlightColor]);

  // ── Get the Fabric canvas instance ────────────────────────────────
  const getFabricCanvas = useCallback((): FabricCanvas | null => {
    return (window as any).__fabricCanvas ?? null;
  }, []);

  // ── Split & save helper (mirrors DrawingCanvas logic) ─────────────
  const splitAndSave = useCallback(
  (fc: FabricCanvas) => {
    const json = fc.toJSON();
    const allObjects = fc.getObjects();

    // SINGLE PAGE MODE
    if (viewMode !== "double" || !rightPage) {
      saveCanvas(currentPage, JSON.stringify(json));
      return;
    }

    // DOUBLE PAGE MODE
    const halfW = fc.getWidth() / 2;

    const leftObjs: any[] = [];
    const rightObjs: any[] = [];

    allObjects.forEach((obj: any) => {
      const raw = obj.toJSON();
      const bound = obj.getBoundingRect();
      const centerX = bound.left + bound.width / 2;

      // LEFT PAGE
      if (centerX < halfW) {
        leftObjs.push(raw);
      } 
      // RIGHT PAGE
      else {
        rightObjs.push({
          ...raw,
          left: (raw.left || 0) - halfW, // shift to right page
        });
      }
    });

    // SAVE SEPARATELY
    saveCanvas(
      currentPage,
      JSON.stringify({ ...json, objects: leftObjs })
    );

    saveCanvas(
      rightPage,
      JSON.stringify({ ...json, objects: rightObjs })
    );
  },
  [viewMode, rightPage, currentPage, saveCanvas]
);

  // ── Undo handler ──────────────────────────────────────────────────
  const handleUndo = useCallback(() => {
    const fc = getFabricCanvas();
    if (!fc) return;

    const objects = fc.getObjects();
    if (objects.length === 0) return;

    const lastObj = objects[objects.length - 1];
    if (!lastObj) return;
    fc.remove(lastObj);
    fc.renderAll();

    // Save updated state (split in double mode)
    splitAndSave(fc);
  }, [getFabricCanvas, splitAndSave]);

  // ── Clear handler ─────────────────────────────────────────────────
  const handleClear = useCallback((target: "left" | "right" | "all") => {
    const fc = getFabricCanvas();
    if (!fc) return;

    if (target === "all" || !rightPage) {
      fc.clear();
      fc.backgroundColor = "transparent";
      fc.renderAll();
      clearCanvas(currentPage);
      if (rightPage) clearCanvas(rightPage);
    } else {
      // Clear only specific page half
      const halfW = fc.getWidth() / 2;
      const allObjects = fc.getObjects();
      
      const objectsToRemove: any[] = [];
      allObjects.forEach((obj) => {
        const bound = obj.getBoundingRect();
        const centerX = bound.left + bound.width / 2;
        if (target === "left" && centerX < halfW) {
          objectsToRemove.push(obj);
        } else if (target === "right" && centerX >= halfW) {
          objectsToRemove.push(obj);
        }
      });

      objectsToRemove.forEach((obj) => {
        fc.remove(obj);
      });
      
      fc.renderAll();
      
      // Save changes (which will update the right/left storage respectively)
      splitAndSave(fc);
    }

    setShowConfirm(false);
  }, [getFabricCanvas, currentPage, rightPage, clearCanvas, splitAndSave]);

  // ── Page selection handler ────────────────────────────────────────
  const handlePageChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const page = parseInt(e.target.value, 10);
      if (!isNaN(page)) {
        setPage(page);
      }
    },
    [setPage],
  );

  const buttonClass =
    "flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40";
  const plainButton = `${buttonClass} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
  const dangerButton = `${buttonClass} border-red-600 bg-red-600 text-white hover:bg-red-700`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={isMobile ? { y: 300, opacity: 0 } : { x: -280, opacity: 0 }}
          animate={isMobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
          exit={isMobile ? { y: 300, opacity: 0 } : { x: -280, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
          className={`fixed z-55 ${
            isMobile
              ? "bottom-14 left-2 right-2 w-auto"
              : "top-[70px] left-4 w-[260px]"
          }`}
          style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
        >
          <div className="rounded-xl border border-slate-200 bg-white text-slate-800 shadow-2xl">
            {/* ── Header ─────────────────────────────────────────────── */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
              <h3 className="text-sm font-semibold">Tools</h3>
              <button
                type="button"
                onClick={() => {
                  setTool("none");
                  toggleToolbar();
                }}
                className="rounded p-1 text-slate-600 hover:bg-slate-100"
                title="Close"
                aria-label="Close tools"
              >
                <X size={16} />
              </button>
            </div>

            {/* ── Tool and actions ───────────────────────────────────── */}
            <div className="space-y-2 p-4">
              <button
                type="button"
                onClick={() => setTool("highlighter")}
                aria-pressed={activeTool === "highlighter"}
                className={`${buttonClass} w-full ${
                  activeTool === "highlighter"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Highlighter size={16} />
                Highlight
              </button>

              {!showConfirm || !hasMarks ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!hasMarks}
                    className={plainButton}
                    title="Undo last drawing"
                  >
                    <Undo2 size={16} />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirm(true)}
                    disabled={!hasMarks}
                    className={`${plainButton} hover:border-red-300 hover:bg-red-50 hover:text-red-700`}
                    title="Clear drawings"
                  >
                    <Trash2 size={16} />
                    Clear
                  </button>
                </div>
              ) : (
                <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-2.5">
                  <p className="text-center text-xs font-medium text-slate-700">
                    {rightPage ? "Clear which page?" : "Clear this page?"}
                  </p>
                  <div className="flex gap-2">
                    {!rightPage && (
                      <button type="button" onClick={() => handleClear("all")} className={dangerButton}>
                        Clear
                      </button>
                    )}
                    {rightPage && leftHasMarks && (
                      <button type="button" onClick={() => handleClear("left")} className={dangerButton}>
                        Page {currentPage}
                      </button>
                    )}
                    {rightPage && rightHasMarks && (
                      <button type="button" onClick={() => handleClear("right")} className={dangerButton}>
                        Page {rightPage}
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {leftHasMarks && rightHasMarks && (
                      <button type="button" onClick={() => handleClear("all")} className={dangerButton}>
                        Both
                      </button>
                    )}
                    <button type="button" onClick={() => setShowConfirm(false)} className={plainButton}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ── Colour ─────────────────────────────────────────────── */}
            <div className="border-t border-slate-200 px-4 py-3">
              <span className="mb-2 block text-xs font-medium text-slate-600">
                Highlight colour
              </span>
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  {HIGHLIGHTER_PRESETS.map(({ name, color }) => (
                    <button
                      key={color}
                      type="button"
                      title={name}
                      aria-label={name}
                      aria-pressed={color === highlightColor}
                      onClick={() => setHighlightColor(color)}
                      className={`h-7 w-7 rounded-md border border-slate-300 ${
                        color === highlightColor ? "ring-2 ring-blue-500 ring-offset-1" : ""
                      }`}
                      style={{ backgroundColor: color.slice(0, 7) }}
                    />
                  ))}
                </div>
                <BoardColorPicker
                  label="Highlight colour"
                  color={highlightColor}
                  onChange={setHighlightColor}
                  presets={HIGHLIGHT_COLORS}
                  pageColors={usedColors}
                  alpha
                />
              </div>
            </div>

            {/* ── Page selection (annotated pages only) ──────────────── */}
            <label className="block border-t border-slate-200 px-4 pb-4 pt-3">
              <span className="mb-2 block text-xs font-medium text-slate-600">
                Page selection
              </span>
              <span className="relative block">
                <select
                  value={annotatedPages.includes(currentPage) ? currentPage : ""}
                  onChange={handlePageChange}
                  disabled={annotatedPages.length === 0}
                  className="w-full cursor-pointer appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-8 text-sm text-slate-800 disabled:cursor-default disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="" disabled>
                    {annotatedPages.length === 0 ? "No highlights yet" : "Go to a highlighted page"}
                  </option>
                  {annotatedPages.map((pageNum) => (
                    <option key={pageNum} value={pageNum}>
                      Page {pageNum}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
              </span>
            </label>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
