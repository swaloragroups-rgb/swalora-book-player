// ============================================
// AppLayout — Main layout wrapper
// ============================================
// Composes: TopBar + Sidebar + BookViewer + Toolbar
// Handles book-only mode, keyboard shortcuts
// ============================================

import { motion } from "framer-motion";
import TopBar, { TOPBAR_HEIGHT } from "./TopBar";
import Sidebar from "./Sidebar";
import Toolbar from "./Toolbar";
import BookViewer from "@/components/book/BookViewer";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useResponsive } from "@/hooks/useResponsive";
import SlideBoardModal from "@/components/slides/SlideBoardModal";
import { useUIStore } from "@/store/useUIStore";

export default function AppLayout() {
  const { isMobile } = useResponsive();
  const isSlideBoardOpen = useUIStore((s) => s.isSlideBoardOpen);
  const setSlideBoardOpen = useUIStore((s) => s.setSlideBoardOpen);

  // Register keyboard shortcuts
  useKeyboardShortcuts();

  return (
    <div
      id="wrapper"
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-surface-dim"
    >
      <motion.div
            initial={{ y: -TOPBAR_HEIGHT.desktop }}
            animate={{ y: 0 }}
            exit={{ y: -TOPBAR_HEIGHT.desktop }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <TopBar />
      </motion.div>

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <main
        id="page-wrapper"
        className="flex flex-1 overflow-hidden transition-all duration-300 pt-[60px] sm:pt-[68px]"
        style={{
          backgroundColor: "var(--theme-surface-bg)",
          paddingBottom: isMobile ? 48 : 56,
        }}
      >
        <BookViewer />
      </main>

      <motion.div
            initial={{ y: 48 }}
            animate={{ y: 0 }}
            exit={{ y: 48 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <Toolbar />
      </motion.div>

      <SlideBoardModal isOpen={isSlideBoardOpen} onClose={() => setSlideBoardOpen(false)} />
    </div>
  );
}
