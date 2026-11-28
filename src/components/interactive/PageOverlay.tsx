// ============================================
// PageOverlay — Shows interactive icons on a page
// ============================================

import { useMemo, useCallback } from "react";
import { getPageLinks } from "@/config/pages.config";
import type { InteractiveItem } from "@/types/book.types";
import InteractiveIcon from "./InteractiveIcon";
import StickyNote from "@/components/notes/StickyNote";
import { useNotesStore } from "@/store/useNotesStore";
import { useUIStore } from "@/store/useUIStore";
import { useEditorStore } from "@/store/useEditorStore";
import DraggableInteractiveIcon from "@/components/editor/DraggableInteractiveIcon";

interface PageOverlayProps {
  pageNum: number;
  onItemClick: (item: InteractiveItem, rect?: DOMRect) => void;
}

export default function PageOverlay({
  pageNum,
  onItemClick,
}: PageOverlayProps) {
  const notes = useNotesStore((s) => s.notes);
  const pageNotes = useMemo(
    () => notes.filter((n) => n.pageNum === pageNum),
    [notes, pageNum],
  );
  const setActiveModal = useUIStore((s) => s.setActiveModal);
  
  // Editor mode state
  const isEditMode = useEditorStore((s) => s.isEditMode);
  const editorPagesData = useEditorStore((s) => s.pagesData);
  const addItem = useEditorStore((s) => s.addItem);
  const selectItem = useEditorStore((s) => s.selectItem);

  const items = useMemo(() => {
    if (isEditMode) {
      return editorPagesData[String(pageNum)] || [];
    }
    try {
      const allLinks = getPageLinks();
      return allLinks[String(pageNum)] || [];
    } catch {
      // Page links not loaded yet
      return [];
    }
  }, [pageNum, isEditMode, editorPagesData]);

  const handleDoubleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditMode) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    addItem(String(pageNum), x, y);
  }, [isEditMode, addItem, pageNum]);

  // Deselect items when clicking on the page background
  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (isEditMode && e.target === e.currentTarget) {
      selectItem(null, null);
    }
  }, [isEditMode, selectItem]);

  if (items.length === 0 && pageNotes.length === 0 && !isEditMode) return null;

  return (
    <div 
      className={`absolute inset-0 z-20 ${isEditMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}`}
      onDoubleClick={handleDoubleClick}
      onClick={handleClick}
      title={isEditMode ? "Double-click to add hotspot" : undefined}
    >
      {items.map((item, idx) => (
        isEditMode ? (
          <DraggableInteractiveIcon
            key={`editor-interactive-${pageNum}-${(item as any)._editorId}`}
            item={item as any}
            pageNum={String(pageNum)}
            orderIndex={idx}
          />
        ) : (
          <InteractiveIcon
            key={`interactive-${pageNum}-${idx}`}
            item={item}
            onClick={onItemClick}
          />
        )
      ))}

      {pageNotes.map((note) => (
        <StickyNote
          key={`note-${note.id}`}
          note={note}
          onOpenNote={(clickedNote) => {
            useNotesStore.getState().setActiveNoteId(clickedNote.id);
            setActiveModal("notes");
          }}
        />
      ))}
    </div>
  );
}
