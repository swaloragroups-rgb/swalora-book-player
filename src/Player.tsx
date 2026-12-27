// ============================================
// Player — loads the book and shows it
// ============================================
import { useEffect, useState } from "react";
import { loadBookConfig } from "@/config/book.config";
import { loadTocData } from "@/config/toc.config";
import { getPageItems, loadPageLinks } from "@/config/pages.config";
import { useBookStore } from "@/store/useBookStore";
import { useBookmarkStore } from "@/store/useBookmarkStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useDrawingStore } from "@/store/useDrawingStore";
import { useUIStore } from "@/store/useUIStore";
import { initStoragePrefix, initPageAspectRatio } from "@/utils/constants";
import { initPlayerTheme } from "@/utils/playerTheme";
import PreLoader from "@/components/layout/PreLoader";
import MessageScreen from "@/components/layout/MessageScreen";
import AppLayout from "@/components/layout/AppLayout";

interface PlayerProps {
  startPage?: number;
  /** Item to open at once, from a QR code. */
  openItemId?: string;
}

async function openBook({ startPage, openItemId }: PlayerProps): Promise<void> {
  useUIStore.getState().reset();

  const [config] = await Promise.all([loadBookConfig(), loadTocData(), loadPageLinks()]);
  initPlayerTheme(config);
  initStoragePrefix(config.id);
  initPageAspectRatio(config.bookWidth, config.bookHeight);
  useBookmarkStore.getState().rehydrate();
  void useNotesStore.getState().rehydrate();
  void useDrawingStore.getState().rehydrate();
  useBookStore.getState().initialize(config.totalPages, startPage);
  document.title = [config.subject, config.class].filter(Boolean).join(" — ");

  const item = startPage && openItemId ? getPageItems(startPage).find((i) => i.id === openItemId) : undefined;
  if (item) window.setTimeout(() => useUIStore.getState().set({ openItem: { item } }), 300);
}

export default function Player(props: PlayerProps) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const isPageReady = useUIStore((s) => s.isPageReady);

  useEffect(() => {
    let alive = true;
    openBook(props).then(
      () => alive && setState("ready"),
      (error) => {
        console.error("Opening the book failed:", error);
        if (alive) setState("error");
      },
    );
    return () => {
      alive = false;
    };
    // A new page or item remounts the player (see its key in App).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state === "error") {
    return <MessageScreen title="This book could not be opened">Check the internet and try again.</MessageScreen>;
  }
  return (
    <>
      <PreLoader isDone={state === "ready" && isPageReady} />
      {state === "ready" && <AppLayout />}
    </>
  );
}
