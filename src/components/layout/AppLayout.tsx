// AppLayout — top bar, book, bottom bar and everything that opens over them
import { useEffect, useState } from "react";
import type { ComponentType, CSSProperties } from "react";
import { toast } from "sonner";
import TopBar from "./TopBar";
import Sidebar from "./Sidebar";
import PhoneBar from "./PhoneBar";
import Toolbar from "./Toolbar";
import BookViewer from "@/components/book/BookViewer";
import DrawingBar from "@/components/annotations/DrawingBar";
import TeachBar from "@/components/teach/TeachBar";
import TeachingOverlay from "@/components/teach/TeachingOverlay";
import ClassTools from "@/components/teach/ClassTools";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useResponsive } from "@/hooks/useResponsive";
import { useNotesStore } from "@/store/useNotesStore";
import { useUIStore } from "@/store/useUIStore";

type Board = ComponentType<{ isOpen: boolean; onClose: () => void }>;

export default function AppLayout() {
  const { isSlideBoardOpen, isTeaching, openItem, set: setUI } = useUIStore();
  const { isMobile, isLandscape } = useResponsive();
  const isPlacing = useNotesStore((s) => s.isPlacing);
  const isSideways = isMobile && isLandscape;
  // The slide board brings a large drawing library; load it when it is opened.
  const [Board, setBoard] = useState<Board | null>(null);
  useEffect(() => {
    if (!isSlideBoardOpen || Board) return;
    const loading = toast.loading("Opening the board…");
    import("@/components/slides/SlideBoardModal").then(
      (module) => setBoard(() => module.default),
      () => {
        setUI({ isSlideBoardOpen: false });
        toast.error("The board did not load. Check the internet.", {
          action: { label: "Retry", onClick: () => setUI({ isSlideBoardOpen: true }) },
        });
      },
    ).finally(() => toast.dismiss(loading));
  }, [isSlideBoardOpen, Board, setUI]);
  useKeyboardShortcuts();

  return (
    <div
      id="wrapper"
      className={`relative flex h-dvh w-screen flex-col overflow-hidden ${isSideways ? "sideways" : ""}`}
      // The dock (index.css) is made of these: whatever floats above the bottom bar stands on it.
      style={{
        ...(isTeaching && !isSideways && { "--bar-h": "calc(var(--teach-h) - var(--safe-b))" }),
        "--audio-h": isMobile && openItem?.item.type === "audio" ? "58px" : "0px",
      } as CSSProperties}
    >
      {!isSideways && <TopBar />}
      <Sidebar />
      <main
        id="page-wrapper"
        className="flex min-h-0 flex-1 overflow-hidden pl-[max(var(--side-w),var(--safe-l))] pr-[var(--safe-r)] pt-[calc(var(--top-h)+var(--safe-t))]"
        style={{ backgroundColor: "var(--theme-surface-bg)", paddingBottom: isTeaching || isMobile ? "var(--dock)" : "calc(var(--dock) + 10px)" }}
      >
        <BookViewer />
      </main>
      {isTeaching ? (
        <>
          <TeachingOverlay />
          <ClassTools />
          <TeachBar />
        </>
      ) : (
        isMobile ? <PhoneBar /> : <Toolbar />
      )}
      {isPlacing && (
        <p role="status" className="fixed inset-x-0 bottom-[calc(var(--dock)+16px)] z-50 mx-auto w-fit rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white">
          Tap the page where the note should go
        </p>
      )}
      <DrawingBar />
      {Board && <Board isOpen={isSlideBoardOpen} onClose={() => setUI({ isSlideBoardOpen: false })} />}
    </div>
  );
}
