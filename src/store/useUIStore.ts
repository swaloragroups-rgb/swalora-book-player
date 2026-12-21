// ============================================
// UI Store — Sidebar, modals, panels, preloader
// ============================================

import { create } from "zustand";

type ModalType =
  | "spotlight"
  | "activity"
  | "video"
  | "print"
  | "shortcuts"
  | null;

interface UIState {
  isSidebarOpen: boolean;
  isToolbarVisible: boolean;
  isPreloaderVisible: boolean;
  activeModal: ModalType;
  /** Separate from activeModal: the minimised board stays open while the player is used. */
  isSlideBoardOpen: boolean;

  // Actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setPreloaderVisible: (visible: boolean) => void;
  setActiveModal: (modal: ModalType) => void;
  setSlideBoardOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isSidebarOpen: false,
  isToolbarVisible: true,
  isPreloaderVisible: true,
  activeModal: null,
  isSlideBoardOpen: false,

  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),

  setSidebarOpen: (open) => set({ isSidebarOpen: open }),

  setPreloaderVisible: (visible) => set({ isPreloaderVisible: visible }),

  setActiveModal: (modal) => set({ activeModal: modal }),

  setSlideBoardOpen: (open) => set({ isSlideBoardOpen: open }),

}));
