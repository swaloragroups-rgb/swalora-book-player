// ============================================
// HotspotEditor — Edit mode for pages.json coordinates
// ============================================

import { useEffect } from "react";
import Player from "@/Player";
import EditorToolbar from "./EditorToolbar";
import { useEditorStore } from "@/store/useEditorStore";

export default function HotspotEditor() {
  const setEditMode = useEditorStore((s) => s.setEditMode);
  const saveChanges = useEditorStore((s) => s.saveChanges);

  useEffect(() => {
    // Enable edit mode when this component mounts
    setEditMode(true);
    
    // Cleanup when component unmounts
    return () => setEditMode(false);
  }, [setEditMode]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-900">
      <EditorToolbar />
      <div className="h-full w-full pl-[244px] relative">
        <Player />
      </div>

      {/* Floating Submit Changes button in the bottom right corner */}
      <button
        onClick={saveChanges}
        className="fixed bottom-6 right-6 z-[9999] bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-lg shadow-2xl transition-all duration-200 active:scale-95 hover:scale-105 flex items-center gap-2 border border-emerald-500/20 cursor-pointer"
        title="Save coordinates changes directly to pages.json"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
          <polyline points="17 21 17 13 7 13 7 21" />
          <polyline points="7 3 7 8 15 8" />
        </svg>
        Submit Changes
      </button>
    </div>
  );
}
