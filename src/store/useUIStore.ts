// ============================================
// UI Store — panels, smartboard tools, loader
// ============================================
import { create } from "zustand";
import type { InteractiveItem } from "@/types/book.types";

export type SidebarTab = "contents" | "media" | "activities";
export type TeachTool = "spotlight" | "curtain" | null;

export interface OpenItem {
  item: InteractiveItem;
  rect?: DOMRect;
}

interface UIState {
  isSidebarOpen: boolean;
  sidebarTab: SidebarTab;
  /** The first page is on screen, so the loader can go. */
  isPageReady: boolean;
  isSlideBoardOpen: boolean;
  /** The activity, video or audio that is open. */
  openItem: OpenItem | null;
  previewPage: number | null;

  // Smartboard teaching mode
  isTeaching: boolean;
  teachTool: TeachTool;
  isTimerOpen: boolean;

  openSidebar: (tab: SidebarTab) => void;
  closeSidebar: () => void;
  set: (
    change: Partial<Omit<UIState, "set" | "openSidebar" | "closeSidebar" | "startTeaching" | "stopTeaching" | "reset">>,
  ) => void;
  startTeaching: () => void;
  stopTeaching: () => void;
  reset: () => void;
}

const TEACH_OFF = { isTeaching: false, teachTool: null, isTimerOpen: false };
const START = {
  isSidebarOpen: false,
  sidebarTab: "contents" as SidebarTab,
  isPageReady: false,
  isSlideBoardOpen: false,
  openItem: null,
  previewPage: null,
  ...TEACH_OFF,
};

export const useUIStore = create<UIState>((set) => ({
  ...START,
  openSidebar: (tab) => set({ isSidebarOpen: true, sidebarTab: tab }),
  closeSidebar: () => set({ isSidebarOpen: false }),
  set: (change) => set(change),
  startTeaching: () => set({ isTeaching: true }),
  stopTeaching: () => set(TEACH_OFF),
  reset: () => set(START),
}));
