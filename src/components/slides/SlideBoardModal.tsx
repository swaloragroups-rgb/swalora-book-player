import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { ChangeEvent, ReactNode, RefObject } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  ImagePlus,
  Loader2,
  Maximize2,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Pencil,
  Plus,
  Presentation,
  Redo2,
  Share2,
  Shapes,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { ActiveSelection, Canvas, FabricImage, IText, PencilBrush, StaticCanvas } from "fabric";
import type { FabricObject, Point, Textbox, XY } from "fabric";
import { toast } from "sonner";
import { RECTANGLE, SHAPE_GROUPS } from "./boardShapes";
import type { ShapeDef } from "./boardShapes";
import {
  applyStyle,
  BOARD_H,
  BOARD_W,
  BoardShape,
  buildShape,
  buildText,
  decorate,
  FONTS,
  loadImage,
  readStyle,
  remeasureText,
  STROKE_WIDTH,
} from "./boardObjects";
import type { BoardStyle } from "./boardObjects";
import { DARK_INK, inkFor, LIGHT_INK } from "./boardColor";
import BoardColorPicker from "./BoardColorPicker";
import NumberField from "./NumberField";
import { jpegsToPdf } from "./boardPdf";
import { giveFile, notesName } from "./shareNotes";
import { useBoardView } from "./useBoardView";
import { useBackToClose } from "@/hooks/useBackToClose";
import { useResponsive } from "@/hooks/useResponsive";
import { getDbItem, setDbItem } from "@/utils/storage";
import { initialFrame, useFloatingWindow, useKeepOnScreen } from "./useFloatingWindow";

type Tool = "select" | "pen" | "eraser" | "text" | "shape";
type Snapshot = Record<string, unknown>;
/** history[cursor] is always the current content of the slide. */
type Slide = { id: number; background: string; thumb: string; history: Snapshot[]; cursor: number };
type BoardStore = { slides: Slide[]; active: number };

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const FIELD = "h-10 w-16 rounded-md border border-slate-300 px-1.5 text-slate-800";
const HISTORY_LIMIT = 40;
const BOARD_COLORS = ["#ffffff", "#111111", "#14532d", "#1e3a5f", "#fef9c3", "#e2e8f0"];
const COLORS = [DARK_INK, LIGHT_INK, "#ef4444", "#f59e0b", "#22c55e", "#2563eb", "#a855f7"];

const PHONE_COLORS = [["Black", DARK_INK], ["Blue", "#2563eb"], ["Red", "#dc2626"], ["Green", "#15803d"], ["White", LIGHT_INK]] as const;
const PHONE_NAV = "flex h-11 items-center gap-0.5 whitespace-nowrap rounded-lg px-1.5 text-sm font-semibold text-blue-700 disabled:text-slate-400";

const TOOL_KEYS: Record<string, Tool> = { v: "select", p: "pen", e: "eraser", t: "text" };

let nextSlideId = 1;
const createSlide = (background: string): Slide => ({
  id: nextSlideId++,
  background,
  thumb: "",
  history: [{ objects: [], background }],
  cursor: 0,
});

/** What is kept on this device: the current content of each slide, without the undo steps. */
type SavedBoard = { active: number; slides: { thumb: string; content: Snapshot }[] };
const SAVE_DELAY = 1000;

export default function SlideBoardModal({ isOpen, onClose }: Props) {
  // Lives here so slides and undo steps survive closing and reopening the board.
  const [store] = useState<{ current: BoardStore }>(() => ({
    current: { slides: [createSlide("#ffffff")], active: 0 },
  }));
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    void getDbItem<SavedBoard | null>("slide_board", null).then((saved) => {
      if (!alive) return;
      if (saved?.slides.length) {
        store.current = {
          active: Math.min(saved.active, saved.slides.length - 1),
          slides: saved.slides.map(({ thumb, content }) => ({
            ...createSlide(String(content.background ?? "#ffffff")),
            thumb,
            history: [content],
          })),
        };
      }
      setIsLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [store]);

  // Phones have another layout, with the canvas in another place.
  const { isMobile } = useResponsive();
  return isOpen && isLoaded ? <SlideBoard key={String(isMobile)} store={store} onClose={onClose} /> : null;
}

function SlideBoard({ store, onClose }: { store: RefObject<BoardStore>; onClose: () => void }) {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const { slides, active } = store.current;
  const slide = slides[active]!;

  // ── Saving ─────────────────────────────────────────────────
  // Every change ends in a re-render, so look for changes after each one.
  const savedRef = useRef<unknown[]>([active, ...slides.map((s) => s.history[s.cursor])]);
  const saveTimer = useRef<number | undefined>(undefined);
  const save = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = undefined;
    const { slides: all, active: open } = store.current;
    const now = [open, ...all.map((s) => s.history[s.cursor])];
    if (now.length === savedRef.current.length && now.every((v, i) => v === savedRef.current[i])) return;
    savedRef.current = now;
    void setDbItem<SavedBoard>("slide_board", {
      active: open,
      slides: all.map((s) => ({ thumb: s.thumb, content: s.history[s.cursor]! })),
    });
  }, [store]);
  useEffect(() => {
    saveTimer.current ??= window.setTimeout(save, SAVE_DELAY);
  });
  useEffect(() => {
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      window.setTimeout(save); // after the canvas has recorded its last change
    };
  }, [save]);

  const [tool, setTool] = useState<Tool>("pen");
  const [shapeDef, setShapeDef] = useState<ShapeDef>(RECTANGLE);
  const [shapesOpen, setShapesOpen] = useState(false);
  const [style, setStyle] = useState<BoardStyle>({
    color: inkFor(slide.background),
    fontSize: 36,
    fontWeight: 400,
    fontFamily: FONTS[0]!,
  });
  const [hasSelection, setHasSelection] = useState(false);
  const [exporting, setExporting] = useState(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shapesRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const loadRef = useRef<AbortController | null>(null);
  const pendingRecord = useRef<number | undefined>(undefined);
  const clipboard = useRef<FabricObject | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const shapesMenuRef = useRef<HTMLDivElement>(null);

  // The board is a floating window and the player behind it stays usable. It can fill the
  // screen, and on phones it always does.
  const { isMobile, isLandscape } = useResponsive();
  const [isWindow, setMinimized] = useState(true);
  const minimized = isWindow && !isMobile;
  /** Phones: the list that is open above the tools. */
  const [panel, setPanel] = useState<"colour" | "more" | "shapes" | null>(null);
  useBackToClose(true, onClose);
  const [frame, setFrame] = useState(initialFrame);
  const { onMoveStart, onResizeStart } = useFloatingWindow(frame, setFrame);
  useKeepOnScreen(shapesMenuRef, shapesOpen);
  /** Whether the last click was on the board, so that is where key presses go. */
  const hasKeyboard = useRef(true);
  // Canvas event handlers are bound once, so they read the current values from here.
  const live = useRef({ tool, shapeDef, style });
  live.current = { tool, shapeDef, style };
  const attachView = useBoardView(isMobile);

  // ── History ────────────────────────────────────────────────
  const record = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    window.clearTimeout(pendingRecord.current);
    pendingRecord.current = undefined;
    const current = store.current.slides[store.current.active]!;
    current.history = [...current.history.slice(0, current.cursor + 1), canvas.toObject()].slice(-HISTORY_LIMIT);
    current.cursor = current.history.length - 1;
    current.thumb = thumbnail(canvas);
    refresh();
  }, [store]);

  /** Sliders, colour pickers and arrow keys fire continuously; keep each burst as one undo step. */
  const recordSoon = () => {
    window.clearTimeout(pendingRecord.current);
    pendingRecord.current = window.setTimeout(record, 300);
  };

  /** Finishes text editing and pending changes so the snapshot is up to date. */
  const commit = useCallback(() => {
    const target = canvasRef.current?.getActiveObject();
    if (target instanceof IText && target.isEditing) target.exitEditing();
    if (pendingRecord.current !== undefined) record();
  }, [record]);

  /** Shows the current snapshot of the active slide on the canvas. */
  const load = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    loadRef.current?.abort();
    const request = new AbortController();
    loadRef.current = request;
    const current = store.current.slides[store.current.active]!;
    canvas.discardActiveObject();
    refresh();
    try {
      await canvas.loadFromJSON(current.history[current.cursor]!, undefined, { signal: request.signal });
    } catch (error) {
      if (request.signal.aborted) return;
      throw error;
    }
    if (request.signal.aborted) return;
    canvas.renderAll();
    current.background = String(canvas.backgroundColor);
    current.thumb = thumbnail(canvas);
    refresh();
  }, [store]);

  const travel = (step: number) => {
    commit();
    const current = store.current.slides[store.current.active]!;
    const cursor = current.cursor + step;
    if (cursor < 0 || cursor >= current.history.length) return;
    current.cursor = cursor;
    void load();
  };

  // ── Canvas setup ───────────────────────────────────────────
  useEffect(() => {
    const host = hostRef.current!;
    const area = host.parentElement!;
    const element = document.createElement("canvas");
    host.appendChild(element);
    const canvas = new Canvas(element, { preserveObjectStacking: true, targetFindTolerance: 8 });
    canvasRef.current = canvas;

    let drag: { start: XY; end: XY; preview: FabricObject | null } | null = null;
    let erasing = false;
    let erased = false;
    /** The second finger came down: what the first one drew was not meant. */
    let isPinched = false;
    const detachView = attachView(canvas, area, () => {
      isPinched = true;
      if (drag?.preview) canvas.remove(drag.preview);
      drag = null;
      if (erasing && erased) void load();
      erasing = false;
      canvas.clearContext(canvas.contextTop);
    });

    const eraseAt = (event: { viewportPoint: Point; scenePoint: Point }) => {
      const hit = canvas
        .getObjects()
        .reverse()
        .find((object) =>
          object instanceof IText || object instanceof FabricImage
            ? object.containsPoint(event.scenePoint)
            : !canvas.isTargetTransparent(object, event.viewportPoint.x, event.viewportPoint.y),
        );
      if (!hit) return;
      canvas.remove(hit);
      erased = true;
    };
    const startTyping = (text: Textbox) => {
      canvas.setActiveObject(text);
      setTool("select");
      text.enterEditing();
    };

    canvas.on("object:added", ({ target }) => decorate(target));
    canvas.on("object:modified", ({ target }) => {
      tuckUnderContents(canvas, target);
      record();
    });
    canvas.on("path:created", ({ path }) => {
      if (isPinched) canvas.remove(path);
      else record();
    });
    // Fired before object:modified, so an emptied text box is gone before the snapshot is taken.
    canvas.on("text:editing:exited", ({ target }) => {
      if (!target.text.trim()) canvas.remove(target);
    });

    const syncSelection = () => {
      const objects = canvas.getActiveObjects();
      setHasSelection(objects.length > 0);
      if (objects.length !== 1) return;
      const current = readStyle(objects[0]!);
      setStyle((previous) => ({ ...previous, ...current }));
    };
    canvas.on("selection:created", syncSelection);
    canvas.on("selection:updated", syncSelection);
    canvas.on("selection:cleared", syncSelection);

    // Leave a toolbar field before the selection changes: its value belongs to the old selection,
    // and keyboard shortcuts should reach the board again.
    canvas.on("mouse:down:before", () => {
      const field = document.activeElement;
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.blur();
    });

    canvas.on("mouse:down", (event) => {
      const point = event.scenePoint;
      isPinched = false;
      switch (live.current.tool) {
        case "shape":
        case "text":
          drag = { start: point, end: point, preview: null };
          break;
        case "eraser":
          erasing = true;
          erased = false;
          eraseAt(event);
          break;
      }
    });

    canvas.on("mouse:move", (event) => {
      if (erasing) eraseAt(event);
      if (!drag) return;
      drag.end = event.scenePoint;
      const { tool: current, shapeDef: def, style: look } = live.current;
      if (drag.preview) canvas.remove(drag.preview);
      drag.preview =
        current === "text"
          ? buildShape(RECTANGLE, drag.start, drag.end, "#2563eb", false, 1)
          : buildShape(def, drag.start, drag.end, look.color, event.e.shiftKey);
      canvas.add(drag.preview);
    });

    canvas.on("mouse:up", (event) => {
      if (erasing) {
        erasing = false;
        if (erased) record();
        return;
      }
      if (!drag) return;
      const { start, end, preview } = drag;
      drag = null;
      if (preview) canvas.remove(preview);
      const { tool: current, shapeDef: def, style: look } = live.current;
      const clicked = Math.hypot(end.x - start.x, end.y - start.y) < 6;

      if (current === "text") {
        const corner = { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y) };
        const text = clicked
          ? buildText(start, 320, look)
          : buildText(corner, Math.max(60, Math.abs(end.x - start.x)), look);
        canvas.add(text);
        startTyping(text);
        return;
      }
      // A plain click drops a default-sized shape centred on the pointer.
      const halfHeight = def.type === "line" ? 0 : 60;
      const object = clicked
        ? buildShape(def, { x: start.x - 80, y: start.y - halfHeight }, { x: start.x + 80, y: start.y + halfHeight }, look.color, false)
        : buildShape(def, start, end, look.color, event.e.shiftKey);
      canvas.add(object);
      tuckUnderContents(canvas, object);
      canvas.setActiveObject(object);
      setTool("select");
      record();
    });

    // Double-click: write on empty board, or centred inside a shape.
    canvas.on("mouse:dblclick", ({ target, scenePoint }) => {
      const { tool: current, style: look } = live.current;
      if (current !== "select" || (target && !(target instanceof BoardShape))) return;
      const text = target
        ? buildText(target.getCenterPoint(), Math.max(60, target.getScaledWidth() * 0.8), look, true)
        : buildText(scenePoint, 320, look);
      canvas.add(text);
      startTyping(text);
    });

    const onFontsLoaded = () => {
      remeasureText(canvas.getObjects());
      canvas.requestRenderAll();
    };
    document.fonts.addEventListener("loadingdone", onFontsLoaded);

    void load();
    return () => {
      document.fonts.removeEventListener("loadingdone", onFontsLoaded);
      commit();
      loadRef.current?.abort();
      detachView();
      canvasRef.current = null;
      // Detach now: dispose is async and would put the bare canvas element back into the host.
      canvas.wrapperEl.remove();
      void canvas.dispose();
    };
  }, [commit, load, record, attachView]);

  // ── Tool mode ──────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const selecting = tool === "select";
    if (!selecting) {
      commit();
      canvas.discardActiveObject();
    }
    canvas.selection = selecting;
    canvas.skipTargetFind = !selecting;
    canvas.defaultCursor =
      selecting ? "default" : tool === "text" ? "text" : tool === "eraser" ? "cell" : "crosshair";
    canvas.setCursor(canvas.defaultCursor);
    canvas.isDrawingMode = tool === "pen";
    if (tool === "pen") {
      const brush = new PencilBrush(canvas);
      brush.color = style.color;
      brush.width = STROKE_WIDTH;
      canvas.freeDrawingBrush = brush;
    }
    canvas.requestRenderAll();
  }, [tool, style.color, commit]);

  // ── Actions ────────────────────────────────────────────────
  const changeStyle = (change: Partial<BoardStyle>) => {
    setStyle((previous) => ({ ...previous, ...change }));
    const canvas = canvasRef.current;
    const objects = canvas?.getActiveObjects() ?? [];
    if (!canvas || objects.length === 0) return;
    objects.forEach((object) => applyStyle(object, change));
    canvas.requestRenderAll();
    recordSoon();
  };

  const removeSelected = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    commit();
    const objects = canvas.getActiveObjects();
    if (objects.length === 0) return;
    canvas.discardActiveObject();
    canvas.remove(...objects);
    record();
  };

  const paste = async (source: FabricObject | null | undefined) => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const copy = await source.clone();
    if (canvasRef.current !== canvas) return;
    canvas.discardActiveObject();
    copy.set({ left: copy.left + 24, top: copy.top + 24 });
    if (copy instanceof ActiveSelection) {
      copy.canvas = canvas;
      copy.forEachObject((object) => canvas.add(object));
      decorate(copy);
    } else {
      canvas.add(copy);
    }
    copy.setCoords();
    canvas.setActiveObject(copy);
    record();
  };

  const duplicate = () => {
    commit();
    void paste(canvasRef.current?.getActiveObject());
  };

  const setBackground = (background: string) => {
    const canvas = canvasRef.current;
    if (!canvas || background === slide.background) return;
    // While the picker is being dragged a snapshot is already pending; keep it as one undo step.
    if (pendingRecord.current === undefined) commit();
    // Default ink would vanish on the new board colour, so flip it along with the board.
    const ink = inkFor(background);
    const oldInk = ink === DARK_INK ? LIGHT_INK : DARK_INK;
    canvas.getObjects().forEach((object) => {
      if (readStyle(object).color === oldInk) applyStyle(object, { color: ink });
    });
    if (style.color === oldInk) setStyle((previous) => ({ ...previous, color: ink }));
    canvas.backgroundColor = background;
    canvas.renderAll();
    slide.background = background;
    refresh();
    recordSoon();
  };

  const openSlide = (index: number) => {
    store.current.active = index;
    const ink = inkFor(store.current.slides[index]!.background);
    setStyle((previous) =>
      previous.color === DARK_INK || previous.color === LIGHT_INK ? { ...previous, color: ink } : previous,
    );
    void load();
  };

  const switchSlide = (index: number) => {
    if (index === active) return;
    commit();
    openSlide(index);
  };

  const addSlide = () => {
    commit();
    slides.push(createSlide(slide.background));
    openSlide(slides.length - 1);
  };

  /** After the last slide comes a new one. */
  const nextSlide = () => (active === slides.length - 1 ? addSlide() : switchSlide(active + 1));

  const removeSlide = (index: number) => {
    if (slides.length < 2) return;
    commit();
    slides.splice(index, 1);
    openSlide(Math.min(active > index ? active - 1 : active, slides.length - 1));
  };

  const importImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const canvas = canvasRef.current;
    if (!file || !canvas) return;
    try {
      const image = await loadImage(file);
      if (canvasRef.current !== canvas) return;
      image.set({ left: BOARD_W / 2, top: BOARD_H / 2 });
      canvas.add(image);
      setTool("select");
      canvas.setActiveObject(image);
      record();
    } catch {
      toast.error("Could not open this image");
    }
  };

  const exportPdf = async () => {
    commit();
    setExporting(true);
    try {
      const pages: string[] = [];
      for (const item of slides) {
        const page = new StaticCanvas(undefined, { width: BOARD_W, height: BOARD_H, enableRetinaScaling: false });
        await page.loadFromJSON(item.history[item.cursor]!);
        pages.push(page.toDataURL({ format: "jpeg", quality: 0.92, multiplier: 2 }));
        await page.dispose();
      }
      await giveFile(new File([jpegsToPdf(pages, BOARD_W * 2, BOARD_H * 2)], `${notesName()}.pdf`, { type: "application/pdf" }), isMobile);
    } catch {
      toast.error("Could not create the PDF");
    } finally {
      setExporting(false);
    }
  };

  // ── Keyboard ───────────────────────────────────────────────
  const onKey = (event: KeyboardEvent) => {
    // Typing in a text box or using a field: leave the keys alone.
    const target = event.target as Element;
    if (target.closest("input, textarea, select, [data-own-keys]")) return;
    if (minimized && !hasKeyboard.current) return;
    // Keep the reader behind the board from turning pages or closing the board.
    event.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const key = event.key.toLowerCase();
    const selected = canvas.getActiveObject();

    if (event.ctrlKey || event.metaKey) {
      if (key === "z") travel(event.shiftKey ? 1 : -1);
      else if (key === "y") travel(1);
      else if (key === "d") duplicate();
      else if (key === "c") clipboard.current = selected ?? clipboard.current;
      else if (key === "v") void paste(clipboard.current);
      else if (key === "a") {
        setTool("select");
        canvas.discardActiveObject();
        const objects = canvas.getObjects();
        if (objects.length === 1) canvas.setActiveObject(objects[0]!);
        else if (objects.length) canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
        canvas.requestRenderAll();
      } else return;
    } else if (key === "delete" || key === "backspace") {
      removeSelected();
    } else if (key === "escape") {
      setShapesOpen(false);
      setTool("select");
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    } else if (key.startsWith("arrow") && selected) {
      const step = event.shiftKey ? 10 : 2;
      selected.set({
        left: selected.left + (key === "arrowright" ? step : key === "arrowleft" ? -step : 0),
        top: selected.top + (key === "arrowdown" ? step : key === "arrowup" ? -step : 0),
      });
      selected.setCoords();
      canvas.requestRenderAll();
      recordSoon();
    } else if (TOOL_KEYS[key]) {
      setTool(TOOL_KEYS[key]);
    } else return;
    event.preventDefault();
  };
  const onKeyRef = useRef(onKey);
  onKeyRef.current = onKey;
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyRef.current(event);
    const onPointerDown = (event: PointerEvent) => {
      hasKeyboard.current = !!rootRef.current?.contains(event.target as Node);
    };
    window.addEventListener("keydown", listener, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", listener, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, []);

  useEffect(() => {
    if (!shapesOpen) return;
    const close = (event: PointerEvent) => {
      if (!shapesRef.current?.contains(event.target as Node)) setShapesOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [shapesOpen]);

  const pickShape = (def: ShapeDef) => {
    setShapeDef(def);
    setTool("shape");
    setShapesOpen(false);
    setPanel(null);
  };

  const pageColors = [
    ...new Set([
      slide.background,
      ...(canvasRef.current?.getObjects() ?? []).flatMap((object) => readStyle(object).color ?? []),
    ]),
  ];

  if (isMobile) {
    const choose = (next: Tool) => {
      setTool(next);
      setPanel(null);
    };
    /** Closes the list after a choice. */
    const then = (action: () => void) => () => {
      setPanel(null);
      action();
    };
    const open = (name: typeof panel) => setPanel(panel === name ? null : name);
    const isLast = active === slides.length - 1;
    return (
      <div ref={rootRef} role="dialog" aria-modal aria-label="Slide board" className="fixed inset-0 z-[90] flex flex-col bg-slate-200 pb-[var(--safe-b)] pl-[var(--safe-l)] pr-[var(--safe-r)] pt-[var(--safe-t)] text-slate-800">
        <header className="flex h-12 shrink-0 items-center gap-1 border-b border-slate-200 bg-white px-1">
          <button type="button" disabled={active === 0} onClick={() => switchSlide(active - 1)} className={PHONE_NAV}><ChevronLeft size={18} /> Previous</button>
          <span className="whitespace-nowrap px-1 text-sm font-semibold tabular-nums">{active + 1} / {slides.length}</span>
          <button type="button" onClick={nextSlide} aria-label={isLast ? "Next: new slide" : "Next"} className={PHONE_NAV}>Next {isLast ? <Plus size={18} /> : <ChevronRight size={18} />}</button>
          <span className="flex-1" />
          <PhoneTool label="Share PDF" disabled={exporting} onClick={exportPdf}>{exporting ? <Loader2 className="animate-spin" /> : <Share2 />}</PhoneTool>
          <PhoneTool label="Close" onClick={onClose}><X /></PhoneTool>
        </header>
        <div className={`flex min-h-0 flex-1 ${isLandscape ? "" : "flex-col-reverse"}`}>
          <div role="toolbar" aria-label="Tools" className={`flex shrink-0 justify-around bg-white [scrollbar-width:none] ${isLandscape ? "w-[52px] flex-col items-center overflow-y-auto border-r" : "h-[54px] items-center border-t"} border-slate-200`}>
            <PhoneTool label="Pen" active={tool === "pen"} onClick={() => choose("pen")}><Pencil /></PhoneTool>
            <PhoneTool label="Eraser" active={tool === "eraser"} onClick={() => choose("eraser")}><Eraser /></PhoneTool>
            <PhoneTool label="Colour" active={panel === "colour"} onClick={() => open("colour")}>
              <span className="h-7 w-7 rounded-full border-2 border-slate-300" style={{ background: style.color }} />
            </PhoneTool>
            <PhoneTool label="Text" active={tool === "text"} onClick={() => choose("text")}><Type /></PhoneTool>
            <PhoneTool label="Undo" disabled={slide.cursor === 0} onClick={() => travel(-1)}><Undo2 /></PhoneTool>
            <PhoneTool label="Redo" disabled={slide.cursor === slide.history.length - 1} onClick={() => travel(1)}><Redo2 /></PhoneTool>
            <PhoneTool label="More" active={panel === "more"} onClick={() => open("more")}><MoreHorizontal /></PhoneTool>
          </div>
          <section className="flex min-h-0 min-w-0 flex-1 touch-none items-center justify-center overflow-hidden">
            <div ref={hostRef} className="shrink-0" />
          </section>
        </div>

        {panel && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setPanel(null)} />
            <div className={`absolute z-20 max-h-[70dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-2xl ${
              isLandscape ? "bottom-[calc(var(--safe-b)+8px)] left-[calc(var(--safe-l)+60px)] w-80" : "inset-x-2 bottom-[calc(var(--safe-b)+62px)]"
            }`}>
              {panel === "colour" && (
                <div className="flex justify-around">
                  {PHONE_COLORS.map(([name, color]) => (
                    <button key={name} type="button" aria-label={name} title={name} aria-pressed={style.color === color} onClick={then(() => changeStyle({ color }))} className="flex h-12 w-12 items-center justify-center">
                      <span className={`h-9 w-9 rounded-full border border-slate-400 ${style.color === color ? "ring-2 ring-blue-600 ring-offset-2" : ""}`} style={{ background: color }} />
                    </button>
                  ))}
                </div>
              )}
              {panel === "shapes" && <ShapeList current={tool === "shape" ? shapeDef : null} onPick={pickShape} />}
              {panel === "more" && (
                <>
                  <div className="grid grid-cols-3 gap-1">
                    <PhoneItem label="Select" onClick={() => choose("select")}><MousePointer2 /></PhoneItem>
                    <PhoneItem label="Shapes" onClick={() => setPanel("shapes")}><Shapes /></PhoneItem>
                    <PhoneItem label="Image" onClick={then(() => fileInputRef.current?.click())}><ImagePlus /></PhoneItem>
                    {hasSelection && <PhoneItem label="Copy" onClick={then(duplicate)}><Copy /></PhoneItem>}
                    {hasSelection && <PhoneItem label="Delete" onClick={then(removeSelected)}><Trash2 /></PhoneItem>}
                    {slides.length > 1 && <PhoneItem label="Delete slide" onClick={then(() => window.confirm(`Delete slide ${active + 1}?`) && removeSlide(active))}><Trash2 /></PhoneItem>}
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-200 px-2 pt-2 text-sm font-medium">
                    Text size
                    <NumberField label="Font size" min={8} max={400} value={style.fontSize} onChange={(fontSize) => changeStyle({ fontSize })} className="h-11 w-20 rounded-md border border-slate-300 px-2" />
                  </div>
                  <div className="flex items-center justify-between px-2 pt-1 text-sm font-medium">
                    Slide
                    <span className="flex">
                      {BOARD_COLORS.slice(0, 5).map((color) => (
                        <button key={color} type="button" aria-label={`Slide colour ${color}`} aria-pressed={slide.background === color} onClick={() => setBackground(color)} className="flex h-11 w-11 items-center justify-center">
                          <span className={`h-8 w-8 rounded border border-slate-400 ${slide.background === color ? "ring-2 ring-blue-600 ring-offset-2" : ""}`} style={{ background: color }} />
                        </button>
                      ))}
                    </span>
                  </div>
                </>
              )}
            </div>
          </>
        )}
        <input ref={fileInputRef} type="file" accept="image/*" onChange={importImage} className="hidden" />
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal={!minimized}
      aria-label="Slide board"
      style={minimized ? frame : undefined}
      className={`fixed z-[90] flex flex-col bg-slate-200 ${minimized ? "rounded-xl shadow-2xl ring-1 ring-slate-400" : "inset-0"}`}
    >
      {minimized && (
        <div
          onPointerDown={onMoveStart}
          onDoubleClick={() => setMinimized(false)}
          title="Drag to move"
          className="flex shrink-0 cursor-move touch-none select-none items-center gap-2 rounded-t-xl bg-slate-800 py-1 pl-3 pr-1 text-white"
        >
          <Presentation size={16} />
          <span className="flex-1 text-sm font-semibold">Slide Board</span>
          <button type="button" title="Maximise" aria-label="Maximise" onClick={() => setMinimized(false)} className="flex h-10 w-10 items-center justify-center rounded hover:bg-white/20"><Maximize2 size={15} /></button>
          <button type="button" title="Close" aria-label="Close" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded hover:bg-red-500"><X size={16} /></button>
        </div>
      )}
      <header className="relative z-20 flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-3 py-2">
        {!minimized && (
          <div className="mr-2 flex items-center gap-2">
            <Presentation className="text-blue-600" size={20} />
            <h2 className="hidden font-bold text-slate-900 lg:block">Slide Board</h2>
          </div>
        )}

        <ToolButton label="Select (V)" active={tool === "select"} onClick={() => setTool("select")}><MousePointer2 size={18} /></ToolButton>
        <ToolButton label="Pen (P)" active={tool === "pen"} onClick={() => setTool("pen")}><Pencil size={18} /></ToolButton>
        <ToolButton label="Eraser (E)" active={tool === "eraser"} onClick={() => setTool("eraser")}><Eraser size={18} /></ToolButton>

        <div ref={shapesRef} className="relative">
          <ToolButton label="Shapes" active={tool === "shape" || shapesOpen} expanded={shapesOpen} onClick={() => setShapesOpen((open) => !open)}>
            {tool === "shape" ? <ShapeIcon def={shapeDef} /> : <Shapes size={18} />}
            <span className="text-sm font-semibold">Shapes</span>
            <ChevronDown size={14} />
          </ToolButton>
          {shapesOpen && (
            <div ref={shapesMenuRef} className="absolute left-0 top-full mt-2 max-h-[70vh] w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl max-sm:fixed max-sm:inset-x-3 max-sm:top-24 max-sm:w-auto">
              <ShapeList current={tool === "shape" ? shapeDef : null} onPick={pickShape} />
            </div>
          )}
        </div>

        <ToolButton label="Text (T)" active={tool === "text"} onClick={() => setTool("text")}>
          <Type size={18} />
          <span className="text-sm font-semibold">Text</span>
        </ToolButton>
        <ToolButton label="Import image" onClick={() => fileInputRef.current?.click()}><ImagePlus size={18} /></ToolButton>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={importImage} className="hidden" />
        <Divider />
        <ToolButton label="Undo (Ctrl+Z)" disabled={slide.cursor === 0} onClick={() => travel(-1)}><Undo2 size={18} /></ToolButton>
        <ToolButton label="Redo (Ctrl+Y)" disabled={slide.cursor === slide.history.length - 1} onClick={() => travel(1)}><Redo2 size={18} /></ToolButton>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={exportPdf}
            disabled={exporting}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Download size={16} /> {exporting ? "Saving…" : "Save as PDF"}
          </button>
          {!minimized && (
            <>
              <ToolButton label="Minimise" onClick={() => setMinimized(true)}><Minus size={20} /></ToolButton>
              <ToolButton label="Close" onClick={onClose}><X size={20} /></ToolButton>
            </>
          )}
        </div>
      </header>

      <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-1.5">
          Slide
          <BoardColorPicker label="Slide colour" color={slide.background} onChange={setBackground} presets={BOARD_COLORS} pageColors={pageColors} />
        </div>
        <Divider />
        <div className="flex items-center gap-1.5">
          Size
          <NumberField label="Font size" min={8} max={400} value={style.fontSize} onChange={(fontSize) => changeStyle({ fontSize })} className={FIELD} />
        </div>
        <div className="flex items-center gap-1.5">
          Weight
          <NumberField label="Font weight" min={100} max={900} step={100} value={style.fontWeight} onChange={(fontWeight) => changeStyle({ fontWeight })} className={FIELD} />
        </div>
        <label className="flex items-center gap-1.5">
          Font
          <select value={style.fontFamily} onChange={(event) => changeStyle({ fontFamily: event.target.value })} className="h-10 w-36 rounded-md border border-slate-300 bg-white px-1.5 text-slate-800">
            {FONTS.map((font) => <option key={font} value={font} style={{ fontFamily: font }}>{font}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-1.5">
          Colour
          <BoardColorPicker label="Colour" color={style.color} onChange={(color) => changeStyle({ color })} presets={COLORS} pageColors={pageColors} alpha />
        </div>
        <div className="ml-auto flex items-center">
          <ToolButton label="Duplicate (Ctrl+D)" disabled={!hasSelection} onClick={duplicate}><Copy size={16} /></ToolButton>
          <ToolButton label="Delete (Del)" disabled={!hasSelection} onClick={removeSelected}><Trash2 size={16} /></ToolButton>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className={`flex w-20 shrink-0 flex-col gap-2 overflow-y-auto border-r border-slate-200 bg-slate-50 p-2 ${minimized ? "rounded-bl-xl" : "sm:w-32"}`}>
          {slides.map((item, index) => (
            <div key={item.id} className="group relative shrink-0">
              <button
                type="button"
                aria-label={`Slide ${index + 1}`}
                onClick={() => switchSlide(index)}
                style={{ backgroundColor: item.background }}
                className={`block aspect-video w-full overflow-hidden rounded border-2 ${index === active ? "border-blue-500" : "border-slate-300"}`}
              >
                {item.thumb && <img src={item.thumb} alt="" className="h-full w-full" />}
              </button>
              <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-slate-900/60 px-1 text-[10px] text-white">{index + 1}</span>
              {slides.length > 1 && (
                <button
                  type="button"
                  title="Delete slide"
                  aria-label={`Delete slide ${index + 1}`}
                  onClick={() => removeSlide(index)}
                  className="absolute right-1 top-1 rounded bg-white/90 p-0.5 text-slate-600 shadow hover:text-red-600 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addSlide}
            title="Add slide"
            aria-label="Add slide"
            className="flex aspect-video w-full shrink-0 items-center justify-center rounded border-2 border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-600"
          >
            <Plus size={20} />
          </button>
        </aside>
        <section className="flex min-w-0 flex-1 items-center justify-center overflow-hidden">
          <div ref={hostRef} className="shrink-0 shadow-xl" />
        </section>
      </div>

      {minimized && (
        <div
          onPointerDown={onResizeStart}
          title="Drag to resize"
          className="absolute bottom-0 right-0 h-5 w-5 cursor-nwse-resize touch-none rounded-br-xl border-b-4 border-r-4 border-slate-500"
        />
      )}
    </div>
  );
}

/** Moves a shape below whatever it surrounds, so clicks still reach the items inside it. */
function tuckUnderContents(canvas: Canvas, shape: FabricObject) {
  if (!(shape instanceof BoardShape)) return;
  const objects = canvas.getObjects();
  const lowest = objects.findIndex((object) => object !== shape && object.isContainedWithinObject(shape));
  if (lowest !== -1 && lowest < objects.indexOf(shape)) canvas.moveObjectTo(shape, lowest);
}

/** The whole slide, also when only a part of it is on screen. */
function thumbnail(canvas: Canvas) {
  const zoom = canvas.getZoom();
  const [, , , , left, top] = canvas.viewportTransform;
  const width = BOARD_W * zoom;
  return canvas.toDataURL({ format: "jpeg", quality: 0.7, multiplier: 240 / width, left, top, width, height: BOARD_H * zoom });
}

function ShapeList({ current, onPick }: { current: ShapeDef | null; onPick: (def: ShapeDef) => void }) {
  return SHAPE_GROUPS.map((group) => (
    <div key={group.title} className="mb-3 last:mb-0">
      <h3 className="mb-1 text-xs font-bold text-slate-700">{group.title}</h3>
      <div className="grid grid-cols-8 gap-0.5 pointer-coarse:grid-cols-6">
        {group.shapes.map((def) => (
          <button
            key={def.id}
            type="button"
            title={def.label}
            aria-label={def.label}
            onClick={() => onPick(def)}
            className={`flex aspect-square items-center justify-center rounded hover:bg-blue-50 hover:text-blue-600 ${current?.id === def.id ? "bg-blue-100 text-blue-700" : "text-slate-700"}`}
          >
            <ShapeIcon def={def} />
          </button>
        ))}
      </div>
    </div>
  ));
}

function PhoneTool({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg disabled:opacity-35 [&_svg]:h-[22px] [&_svg]:w-[22px] ${active ? "bg-blue-100 text-blue-700" : ""}`}>
      {children}
    </button>
  );
}

function PhoneItem({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium hover:bg-slate-100 [&_svg]:h-5 [&_svg]:w-5">
      {children}
      {label}
    </button>
  );
}

function ToolButton({
  label,
  active,
  expanded,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2 disabled:opacity-35 ${
        active ? "bg-blue-100 text-blue-700" : "text-slate-700 enabled:hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px bg-slate-200" />;
}

function ShapeIcon({ def }: { def: ShapeDef }) {
  let d: string;
  if (def.type === "path") {
    d = def.path(16, 16);
  } else {
    const straight = def.line === "straight";
    d = { straight: "M1 1L15 15", elbow: "M1 2H8V14H15", curve: "M1 2C8 2 8 14 15 14" }[def.line];
    if (def.heads !== "none") d += straight ? "M10 15H15V10" : "M12 11L15 14L12 17";
    if (def.heads === "both") d += straight ? "M6 1H1V6" : "M4 -1L1 2L4 5";
  }
  return (
    <svg width="20" height="20" viewBox="-2 -2 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
