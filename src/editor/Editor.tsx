// ============================================
// Editor — /#/edit, only with `npm run dev`
// ============================================
// Places icons on the pages with the mouse and saves pages.json (see editorSave in vite.config.ts).
// ============================================
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { loadBookConfig } from "@/config/book.config";
import { getAllPages, loadPageLinks } from "@/config/pages.config";
import { getItemKind } from "@/components/page/itemKinds";
import type { BookConfig, InteractiveItem, PageData } from "@/types/book.types";
import { getPageImagePath } from "@/utils/pageCalculations";

type Pages = Record<string, PageData>;

const round = (n: number) => Math.round(n * 10000) / 10000;
const within = (n: number, max = 1) => round(Math.min(max, Math.max(0, n)));
const KINDS = [
  { name: "quiz", icon: "interactivities", type: "iframe" },
  { name: "flashcard", icon: "flashCard", type: "iframe" },
  { name: "hotspot", icon: "hotspot", type: "iframe" },
  { name: "popup", icon: "personalhotspot", type: "iframe" },
  { name: "speaking", icon: "microphone", type: "iframe" },
  { name: "video", icon: "video", type: "video" },
  { name: "audio", icon: "audio", type: "audio" },
] as const;

const field = "h-9 w-full rounded border border-slate-300 bg-white px-2 text-sm text-slate-900";
const button = "flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold";

export default function Editor() {
  const [config, setConfig] = useState<BookConfig | null>(null);
  const [error, setError] = useState("");
  const [pages, setPages] = useState<Pages>({});
  const [isChanged, setIsChanged] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void (async () => {
      const [loaded] = await Promise.all([loadBookConfig(), loadPageLinks()]);
      setPages(structuredClone(getAllPages()));
      setConfig(loaded);
    })().catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!isChanged) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isChanged]);

  if (error) return <p className="p-8 text-red-700">{error}</p>;
  if (!config) return null;

  const items = pages[page]?.items ?? [];

  const change = (changed: InteractiveItem[]) => {
    setPages((all) => ({ ...all, [page]: { items: changed } }));
    setIsChanged(true);
  };
  const changeItem = (index: number, data: Partial<InteractiveItem>) =>
    change(items.map((it, i) => (i === index ? { ...it, ...data } : it)));
  const newId = (start: string) => {
    const ids = new Set(items.map((x) => x.id));
    let n = 1;
    while (ids.has(`${start}-${n}`)) n++;
    return `${start}-${n}`;
  };

  /** Follows the pointer; reports the movement as a part of the page. */
  const drag = (e: ReactPointerEvent, onMove: (dx: number, dy: number) => void) => {
    e.preventDefault();
    e.stopPropagation();
    const box = boxRef.current!.getBoundingClientRect();
    const move = (ev: PointerEvent) => onMove((ev.clientX - e.clientX) / box.width, (ev.clientY - e.clientY) / box.height);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", () => window.removeEventListener("pointermove", move), { once: true });
  };

  const save = async () => {
    try {
      const response = await fetch("/__save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pages),
      });
      if (!response.ok) throw new Error(await response.text());
      setIsChanged(false);
      toast.success("Saved. Reload the book to see it.");
    } catch (e) {
      toast.error("Not saved", { description: String(e) });
    }
  };

  const item = items.findIndex((i) => i.id === selected);

  return (
    <div className="flex h-dvh bg-slate-200 text-slate-900">
      <div className="flex flex-1 items-start justify-center overflow-auto p-4">
        <div ref={boxRef} className="relative h-[calc(100dvh-32px)] shrink-0 touch-none select-none bg-white shadow-xl"
          style={{ aspectRatio: `${config.bookWidth}/${config.bookHeight}` }} onPointerDown={() => setSelected("")} data-editor-page>
          <img src={getPageImagePath(page)} alt={`Page ${page}`} className="pointer-events-none h-full w-full" />
          {items.map((it, i) => {
            const { Icon, color } = getItemKind(it);
            return (
              <span key={it.id ?? i} title={it.title}
                className={`absolute flex h-11 w-11 cursor-move items-center justify-center rounded-full border-2 text-white shadow ${it.id === selected ? "border-orange-600" : "border-white"}`}
                style={{ left: `${it.x}%`, top: `${it.y}%`, background: color }}
                onPointerDown={(e) => {
                  const id = it.id ?? newId("item");
                  if (!it.id) changeItem(i, { id });
                  setSelected(id);
                  drag(e, (dx, dy) => changeItem(i, { id, x: `${Math.round(within(Number(it.x) / 100 + dx, 0.95) * 1000) / 10}`, y: `${Math.round(within(Number(it.y) / 100 + dy, 0.96) * 1000) / 10}` }));
                }}
              ><Icon size={20} /></span>
            );
          })}
        </div>
      </div>

      <aside className="flex w-96 shrink-0 flex-col gap-4 overflow-y-auto bg-white p-4 shadow-xl">
        <div className="flex items-center gap-2">
          <label className="flex flex-1 items-center gap-2 text-sm font-semibold">
            Page
            <input type="number" min={1} max={config.totalPages} value={page} className={`${field} w-20`}
              onChange={(e) => {
                setPage(Math.min(config.totalPages, Math.max(1, Number(e.target.value) || 1)));
                setSelected("");
              }} />
            of {config.totalPages}
          </label>
          <button type="button" onClick={() => void save()} disabled={!isChanged} className={`${button} bg-green-700 text-white disabled:opacity-40`}><Save size={16} /> Save</button>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-bold">New icon</h2>
          <div className="flex flex-wrap gap-1.5">
            {KINDS.map((k) => (
              <button key={k.name} type="button" className={`${button} bg-slate-100 hover:bg-slate-200`}
                onClick={() => {
                  const id = newId(k.name);
                  change([...items, { id, x: "45", y: "45", title: k.name, icon: `img/icons/${k.icon}.svg`, link: "resources/", type: k.type, size: "1024x720" }]);
                  setSelected(id);
                }}
              ><Plus size={14} /> {k.name}</button>
            ))}
          </div>
        </div>

        {item >= 0 && (
          <section className="flex flex-col gap-2 rounded-lg bg-orange-50 p-3">
            <h2 className="font-bold">Icon {items[item]!.id}</h2>
            <label className="text-xs font-semibold">Title<input className={field} value={items[item]!.title} onChange={(e) => changeItem(item, { title: e.target.value })} /></label>
            <label className="text-xs font-semibold">File<input className={field} value={items[item]!.link} onChange={(e) => changeItem(item, { link: e.target.value })} /></label>
            <button type="button" onClick={() => change(items.filter((_, i) => i !== item))} className={`${button} self-start text-red-700 hover:bg-red-100`}><Trash2 size={16} /> Delete</button>
          </section>
        )}
      </aside>
    </div>
  );
}
