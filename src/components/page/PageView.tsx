// ============================================
// PageView — one page with everything that lies on it
// ============================================
// Used in the book and on phones. All layers use positions relative to the page, so they fit at any size.
// ============================================
import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { getPageImagePath } from "@/utils/pageCalculations";
import { useUIStore } from "@/store/useUIStore";
import DrawLayer from "./DrawLayer";
import IconLayer from "./IconLayer";
import NotesLayer from "./NotesLayer";

interface PageViewProps {
  pageNum: number;
  /** Shown width in CSS pixels. */
  width: number;
  onClick?: () => void;
}

export default function PageView({ pageNum, width, onClick }: PageViewProps) {
  return (
    <div className="relative h-full w-full bg-white" onClick={onClick}>
      <PageImage pageNum={pageNum} />
      <DrawLayer pageNum={pageNum} />
      <IconLayer pageNum={pageNum} pageWidth={width} />
      <NotesLayer pageNum={pageNum} />
    </div>
  );
}

function PageImage({ pageNum }: { pageNum: number }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retryKey, setRetryKey] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const retry = retryKey ? `?r=${retryKey}` : ""; // a new address, or the browser repeats the old failure

  const onReady = () => {
    setState("ready");
    useUIStore.getState().set({ isPageReady: true });
  };
  // A connection that hangs reports no error.
  useEffect(() => {
    if (state !== "loading") return;
    const timer = window.setTimeout(() => {
      setState("error");
      useUIStore.getState().set({ isPageReady: true });
    }, 30_000);
    return () => clearTimeout(timer);
  }, [state]);
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth) onReady();
  }, []);

  return (
    <>
      {state === "loading" && <div className="skeleton absolute inset-0" />}
      {state === "error" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-gray-50 text-gray-600">
          <span className="px-4 text-center text-sm font-medium">Page {pageNum} did not load. Check the internet.</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setState("loading");
              setRetryKey((k) => k + 1);
            }}
            className="flex min-h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white"
          >
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      )}
      <img
        key={retryKey}
        ref={imgRef}
        src={getPageImagePath(pageNum) + retry}
        alt={`Page ${pageNum}`}
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300 ${
          state === "ready" ? "opacity-100" : "opacity-0"
        }`}
        onLoad={onReady}
        onError={() => {
          setState("error");
          useUIStore.getState().set({ isPageReady: true }); // show the Retry button, not the loader
        }}
        draggable={false}
      />
    </>
  );
}
