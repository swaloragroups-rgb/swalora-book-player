// ActivityModal — an HTML activity (quiz, flashcards, …) in a window
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { InteractiveItem } from "@/types/book.types";
import { bookUrl } from "@/config/paths";
import { parseSize } from "@/utils/pageCalculations";
import { getItemKind } from "@/components/page/itemKinds";
import PopupWindow from "./PopupWindow";
import LoadProblem from "./LoadProblem";

/** Activities share one program, resources/Interactivities/Page; their folders hold only data (unless `standalone`). */
function activityUrl({ link, standalone }: InteractiveItem): string {
  if (standalone) return bookUrl(link);
  const folder = link.match(/^resources\/Interactivities\/([^/]+)\/index\.html$/i)?.[1];
  return bookUrl(folder && folder !== "Page" ? `resources/Interactivities/Page/index.html?page=${folder}` : link);
}

const PATIENCE = 45_000; // the program is large for a slow connection

/** The frame says nothing when a file is missing, so look whether the activity has drawn anything. */
function look(frame: HTMLIFrameElement | null): "waiting" | "ready" | "failed" {
  try {
    const doc = frame!.contentDocument;
    if (!doc) return "failed"; // the browser's own "no internet" page
    if (doc.readyState !== "complete" || doc.URL === "about:blank") return "waiting";
    const root = doc.getElementById("root");
    if (!root) return doc.body.childElementCount ? "ready" : "failed";
    return root.childElementCount ? "ready" : "waiting";
  } catch {
    return "failed";
  }
}

export default function ActivityModal({ item, onClose }: { item: InteractiveItem; onClose: () => void }) {
  const { Icon, color } = getItemKind(item);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const isExternal = /^https?:/i.test(item.link);
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");

  useEffect(() => {
    if (state !== "waiting" || isExternal) return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const now = look(frameRef.current);
      if (now === "waiting" && navigator.onLine && Date.now() - start < PATIENCE) return;
      setState(now === "ready" ? "ready" : "failed");
    }, 250);
    return () => clearInterval(timer);
  }, [state, isExternal]);

  return (
    <PopupWindow title={item.title} Icon={Icon} color={color} size={parseSize(item.size)} onClose={onClose}>
      {state === "failed" ? (
        <LoadProblem what="This activity" onRetry={() => setState("waiting")} />
      ) : (
        <iframe
          ref={frameRef}
          src={activityUrl(item)}
          title={item.title}
          className="h-full w-full border-0"
          allow="autoplay; microphone"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          onLoad={() => {
            if (isExternal) return setState("ready");
            // Escape should also work after a click inside the activity.
            try {
              frameRef.current?.contentWindow?.addEventListener("keydown", (e) => {
                if (e.key === "Escape") onClose();
              });
            } catch {
              // the browser's error page
            }
          }}
        />
      )}
      {state === "waiting" && (
        <p role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm font-medium text-slate-700">
          <Loader2 size={22} className="animate-spin" /> Opening…
        </p>
      )}
    </PopupWindow>
  );
}
