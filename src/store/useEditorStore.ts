import { create } from "zustand";
import pagesDataRaw from "@/data/pages.json";
import type { InteractiveItem } from "@/types/book.types";
import { resolveEditorApi } from "@/utils/editorApi";
import { toast } from "sonner";

export type PagesData = Record<string, InteractiveItem[]>;

// Create a unique ID for new items (UUID v4 like)
function generateId() {
  return "hotspot-" + Math.random().toString(36).substr(2, 9);
}

export interface EditorItem extends InteractiveItem {
  _editorId: string;
}

// Convert raw data to editor data with internal IDs
function initEditorData(): Record<string, EditorItem[]> {
  const data: Record<string, EditorItem[]> = {};
  const pagesData = pagesDataRaw as PagesData;

  for (const [page, items] of Object.entries(pagesData)) {
    data[page] = items.map((item) => ({
      ...item,
      _editorId: item.id ? String(item.id) : generateId(),
    }));
  }
  return data;
}

interface EditorState {
  isEditMode: boolean;
  pagesData: Record<string, EditorItem[]>;
  selectedItemId: string | null;
  selectedPage: string | null;

  setEditMode: (isEditMode: boolean) => void;
  setPagesData: (data: Record<string, EditorItem[]>) => void;
  updateItemPosition: (page: string, id: string, x: number, y: number) => void;
  updateItemDetails: (page: string, id: string, details: Partial<InteractiveItem>) => void;
  addItem: (page: string, x: number, y: number, details?: Partial<InteractiveItem>) => void;
  deleteItem: (page: string, id: string) => void;
  selectItem: (page: string | null, id: string | null) => void;
  saveChanges: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  isEditMode: false,
  pagesData: initEditorData(),
  selectedItemId: null,
  selectedPage: null,

  setEditMode: (isEditMode) => set({ isEditMode }),
  setPagesData: (pagesData) => set({ pagesData }),

  updateItemPosition: (page, id, x, y) => {
    set((state) => {
      const pageItems = state.pagesData[page] || [];
      const updatedItems = pageItems.map((item) =>
        item._editorId === id
          ? { ...item, x: x.toFixed(2), y: y.toFixed(2) }
          : item
      );
      return { pagesData: { ...state.pagesData, [page]: updatedItems } };
    });
  },

  updateItemDetails: (page, id, details) => {
    set((state) => {
      const pageItems = state.pagesData[page] || [];
      const updatedItems = pageItems.map((item) =>
        item._editorId === id ? { ...item, ...details } : item
      );
      return { pagesData: { ...state.pagesData, [page]: updatedItems } };
    });
  },

  addItem: (page, x, y, details = {}) => {
    set((state) => {
      const pageItems = state.pagesData[page] || [];
      const editorId = generateId();
      const newItem: EditorItem = {
        _editorId: editorId,
        id: details.id ?? generateId(), // Provide an id field as well
        x: x.toFixed(2),
        y: y.toFixed(2),
        title: "New Activity",
        icon: "img/icons/interactivities.svg",
        link: "",
        type: "iframe",
        size: "1024x720",
        ...details,
      };
      return {
        pagesData: { ...state.pagesData, [page]: [...pageItems, newItem] },
        selectedItemId: newItem._editorId,
        selectedPage: page,
      };
    });
  },

  deleteItem: (page, id) => {
    set((state) => {
      const pageItems = state.pagesData[page] || [];
      const updatedItems = pageItems.filter((item) => item._editorId !== id);
      return {
        pagesData: { ...state.pagesData, [page]: updatedItems },
        selectedItemId: state.selectedItemId === id ? null : state.selectedItemId,
        selectedPage: state.selectedItemId === id ? null : state.selectedPage,
      };
    });
  },

  selectItem: (page, id) => set({ selectedPage: page, selectedItemId: id }),

  saveChanges: async () => {
    const state = get();
    // Clean up internal IDs before saving
    const exportData: any = {};
    
    // Sort pages
    const sortedPages = Object.keys(state.pagesData).sort((a, b) => Number(a) - Number(b));
    
    for (const page of sortedPages) {
      if (state.pagesData[page] && state.pagesData[page]!.length > 0) {
        exportData[page] = state.pagesData[page]!.map((item) => {
          const { _editorId, ...rest } = item;
          // Ensure x and y are numbers or strings as they were originally
          return {
            ...rest,
            x: isNaN(Number(rest.x)) ? rest.x : Number(rest.x),
            y: isNaN(Number(rest.y)) ? rest.y : Number(rest.y),
          };
        });
      }
    }

    try {
      const editorApi = resolveEditorApi();

      toast.loading("Saving hotspot changes...", { id: "save-pages" });
      const response = await fetch(`${editorApi.baseUrl}/hotspots`, {
        method: 'POST',
        headers: editorApi.headers,
        body: JSON.stringify({ data: exportData }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save changes');
      }

      toast.success("Hotspot changes saved successfully!", { id: "save-pages" });
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "An error occurred while saving", { id: "save-pages" });
    }
  },
}));
