import { useEffect, useState } from "react";
import { useEditorStore } from "@/store/useEditorStore";
import { useBookStore } from "@/store/useBookStore";
import { resolveEditorApi } from "@/utils/editorApi";
import { setTocData } from "@/config/toc.config";
import { toast } from "sonner";
import {
  FileText,
  Headphones,
  Link,
  MapPin,
  Mic,
  StickyNote,
  Video,
} from "lucide-react";

type TemplateOption = {
  key: string;
  label: string;
};

type QuickAddType =
  | "hotspot"
  | "audio"
  | "video"
  | "speaking"
  | "flashcard"
  | "note"
  | "link";

const quickAddItems: {
  type: QuickAddType;
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { type: "hotspot", title: "Hotspot", icon: MapPin },
  { type: "audio", title: "Audio", icon: Headphones },
  { type: "video", title: "Video", icon: Video },
  { type: "speaking", title: "Speaking", icon: Mic },
  { type: "flashcard", title: "Flashcard", icon: FileText },
  { type: "note", title: "Note", icon: StickyNote },
  { type: "link", title: "Link / Popup", icon: Link },
];

export default function EditorToolbar() {
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("");
  const currentPage = useBookStore((s) => s.currentPage);
  const {
    isEditMode,
    selectedItemId,
    selectedPage,
    pagesData,
    updateItemDetails,
    deleteItem,
    selectItem,

    setPagesData,
  } = useEditorStore();

  useEffect(() => {
    if (!isEditMode) return;

    const editorApi = resolveEditorApi();
    fetch(`${editorApi.baseUrl}/activity-templates`)
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((data) => setTemplates(data.templates || []))
      .catch(() => {
        setTemplates([
          { key: "mcq_with_options", label: "MCQ With Options" },
          { key: "fib_sentence_blanks", label: "FIB Sentence Blanks" },
          { key: "matching_text_letter", label: "Matching Text Letter" },
        ]);
      });
  }, [isEditMode]);

  if (!isEditMode) return null;

  function getEditorRequestInit(csvContent: string): RequestInit {
    const editorApi = resolveEditorApi();

    return {
      method: "POST",
      headers: editorApi.headers,
      body: JSON.stringify({ csvContent }),
    };
  }

  function formatPagesData(rawPagesData: Record<string, any[]> = {}) {
    const formattedData: any = {};
    for (const [page, items] of Object.entries(rawPagesData)) {
      formattedData[page] = items.map((item: any) => ({
        ...item,
        _editorId:
          item.id
            ? String(item.id)
            : "hotspot-" + Math.random().toString(36).substring(2, 11),
      }));
    }
    return formattedData;
  }

  const selectedItem =
    selectedPage && selectedItemId
      ? pagesData[selectedPage]?.find((item) => item._editorId === selectedItemId)
      : null;

  const placeX = 8;
  const pageItems = pagesData[String(currentPage)] || [];
  const placeY = Math.min(86, 10 + pageItems.length * 8);

  async function addSavedHotspot(payload: Record<string, unknown>, toastId: string) {
    try {
      const editorApi = resolveEditorApi();
      toast.loading("Adding icon...", { id: toastId });
      const response = await fetch(`${editorApi.baseUrl}/add-hotspot`, {
        method: "POST",
        headers: editorApi.headers,
        body: JSON.stringify({
          page: currentPage,
          x: placeX,
          y: placeY,
          size: "1024x720",
          ...payload,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || errData.error || "Failed to add icon");
      }

      const data = await response.json();
      const formattedPages = formatPagesData(data.pagesData);
      setPagesData(formattedPages);
      const addedItem = formattedPages[String(currentPage)]?.at(-1);
      if (addedItem) selectItem(String(currentPage), addedItem._editorId);
      toast.success("Icon added and saved. Drag it, then submit changes for final position.", { id: toastId });
      return true;
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Unable to add icon", { id: toastId });
      return false;
    }
  }

  function addQuickItem(type: QuickAddType) {
    const item = quickAddItems.find((entry) => entry.type === type);
    const title = item?.title || "Activity";
    const isAudio = type === "audio";
    const isVideo = type === "video";

    void addSavedHotspot({
      title,
      icon: isAudio
        ? "img/icons/audio.svg"
        : isVideo
          ? "img/icons/video.svg"
          : "img/icons/interactivities.svg",
      link: "",
      type: isAudio ? "audio" : isVideo ? "video" : "iframe",
      size: "1024x720",
      activityKind: type,
    }, `add-${type}`);
  }

  async function addInteractivity(template: TemplateOption) {
    try {
      toast.loading("Adding interactivity icon...", { id: "add-interactivity" });
      const added = await addSavedHotspot({
        type: "iframe",
        templateKey: template.key,
        title: template.label,
      }, "add-interactivity");
      if (added) setSelectedTemplateKey("");
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Unable to add interactivity", { id: "add-interactivity" });
    }
  }

  return (
    <div className="fixed left-0 top-0 z-[100] flex h-screen w-[244px] flex-col border-r border-slate-200 bg-white text-slate-900 shadow-xl font-sans">
      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div>
          <h2 className="text-base font-bold text-slate-950">Add Activity</h2>
          <p className="mt-0.5 text-xs text-slate-500">Interactive widgets</p>
        </div>

        <div className="mt-5 rounded bg-orange-50 px-3 py-2 text-xs font-medium text-orange-600">
          Adding on Page {currentPage}
        </div>

        <label className="mt-5 block text-sm font-semibold text-slate-700">
          Activity Template
        </label>
        <select
          value={selectedTemplateKey}
          onChange={(event) => {
            const template = templates.find((entry) => entry.key === event.target.value);
            setSelectedTemplateKey(event.target.value);
            if (template) void addInteractivity(template);
          }}
          className="mt-2 h-10 w-full rounded border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          title="Choose activity template"
        >
          <option value="">Choose template</option>
          {templates.map((template) => (
            <option key={template.key} value={template.key}>
              {template.label}
            </option>
          ))}
        </select>

        <div className="my-5 h-px bg-slate-200" />

        <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Quick Add
        </div>
        <div className="mt-3 flex flex-col gap-1">
          {quickAddItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => addQuickItem(item.type)}
                className="flex h-10 w-full items-center gap-3 rounded px-3 text-left text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:bg-slate-100"
                title={`Add ${item.title}`}
              >
                <Icon size={17} className="shrink-0 text-slate-500" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => addQuickItem("hotspot")}
          className="mt-5 h-10 w-full rounded border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50"
          title="Add blank activity"
        >
          Add Blank Activity
        </button>

        {selectedItem && (
          <>
            <div className="my-5 h-px bg-slate-200" />
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Edit Selected
            </div>
          </>
        )}

        {selectedItem ? (
          <div className="mt-3 flex flex-col gap-2">
            
            <input
              type="text"
              value={selectedItem.title}
              onChange={(e) =>
                updateItemDetails(selectedPage!, selectedItemId!, { title: e.target.value })
              }
              placeholder="Title"
              className="h-9 rounded border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-400"
            />

            <input
              type="text"
              value={(selectedItem as any).tooltip ?? ''}
              onChange={(e) =>
                updateItemDetails(selectedPage!, selectedItemId!, { tooltip: e.target.value } as any)
              }
              placeholder="Tooltip (hover text)"
              className="h-9 rounded border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-400"
            />

            <input
              type="text"
              value={selectedItem.link}
              onChange={(e) =>
                updateItemDetails(selectedPage!, selectedItemId!, { link: e.target.value })
              }
              placeholder="Link / Source"
              className="h-9 rounded border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-400"
            />

            <select
              value={selectedItem.type}
              onChange={(e) => {
                const type = e.target.value as any;
                let icon = "img/icons/interactivities.svg";
                if (type === "video") icon = "img/icons/video.svg";
                if (type === "audio") icon = "img/icons/audio.svg";
                updateItemDetails(selectedPage!, selectedItemId!, { type, icon });
              }}
              className="h-9 rounded border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-400"
            >
              <option value="iframe">Iframe (Activity)</option>
              <option value="video">Video</option>
              <option value="audio">Audio</option>
            </select>

            <button
              onClick={() => deleteItem(selectedPage!, selectedItemId!)}
              className="mt-1 h-9 rounded border border-red-100 bg-red-50 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100"
              title="Delete Hotspot"
            >
              Delete
            </button>
          </div>
        ) : (
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Select an icon on the page to edit title, tooltip, link, or type.
          </p>
        )}

        <div className="my-5 h-px bg-slate-200" />

        <details className="group">
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-slate-500">
            CSV Tools
          </summary>
          <div className="mt-3 flex flex-col gap-2">
          <button
            onClick={() => {
              const csvContent = "Section,Page,Title,Link,IsUnitHeader,MediaType\n" +
                "toc,7,Unit-1 Naming Words,,TRUE,\n" +
                "mediaToc,7,Animation,resources/Animations/Page_7.mp4,TRUE,video\n" +
                "interactiveToc,8,Act 1,resources/Interactivities/Page_8/index.html,FALSE,iframe\n";
              
              const blob = new Blob([csvContent], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "toc_template.csv";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }}
            className="h-9 rounded border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title="Download TOC CSV Template"
          >
            TOC Template
          </button>

          <button
            onClick={() => {
              const csvContent = "page_number,sub_pages,title,name,activity_type,data_keys_main,data_keys_sub1,data_keys_sub2,data_keys_sub3,data_keys_sub4,data_keys_sub5,master_folder,size\n" +
                "12,0,MCQ Practice,mcq_practice,mcq,mcq_with_options,,,,,,,1024x720\n" +
                "15,0,Sentence Blanks,sentence_blanks,fill in the blank,fib_sentence_blanks,,,,,,,1024x720\n" +
                "16,2,Mixed Practice,mixed_practice,matching,matching_text_letter,mcq_with_options,fib_sentence_blanks,,,,,1024x720\n" +
                "18,0,Group Activity,group_activity,group activity,,,,,,," +
                "frontend/player/src/components/Intractivity_templates/group_activity,1280x720\n";
              const blob = new Blob([csvContent], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "pages_input.csv";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }}
            className="h-9 rounded border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title="Download Interactivities CSV Template"
          >
            Interactivities Template
          </button>

          <button
            onClick={() => {
              const mediaCsv = "page_number,type,file_path,title,tooltip\n" +
                "99,video,d:/path/to/your/video.mp4,Page 99 Video,Watch the animation for page 99\n" +
                "99,audio,d:/path/to/your/audio.mp3,Page 99 Audio,Listen to page 99 audio\n";
              const blob = new Blob([mediaCsv], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "media_input.csv";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }}
            className="h-9 rounded border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title="Download Media CSV Template"
          >
            Media Template
          </button>
          
          <label className="flex h-9 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50" title="Upload TOC CSV and generate toc.json">
            Upload TOC CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = async (event) => {
                  const csvContent = event.target?.result as string;
                  try {
                    const editorApi = resolveEditorApi();
                    toast.loading("Saving TOC and generating hotspots...", { id: "save-toc" });
                    const response = await fetch(
                      `${editorApi.baseUrl}/toc-csv`,
                      getEditorRequestInit(csvContent),
                    );

                    if (!response.ok) {
                      const errData = await response.json().catch(() => ({}));
                      throw new Error(errData.detail || errData.error || 'Failed to save TOC');
                    }

                    const data = await response.json();

                    setPagesData(formatPagesData(data.pagesData));
                    if (data.tocData) {
                      setTocData(data.tocData);
                    }

                    toast.success("TOC and hotspots updated successfully!", { id: "save-toc" });
                  } catch (error: any) {
                    console.error(error);
                    toast.error(error.message || "An error occurred while saving TOC", { id: "save-toc" });
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </label>

          <label className="flex h-9 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50" title="Upload Interactivities CSV and generate files">
            Upload Interactivities CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = async (event) => {
                  const csvContent = event.target?.result as string;
                  try {
                    const editorApi = resolveEditorApi();
                    toast.loading("Generating interactivities...", { id: "gen-inter" });
                    const response = await fetch(
                      `${editorApi.baseUrl}/interactivities-csv`,
                      getEditorRequestInit(csvContent),
                    );

                    if (!response.ok) {
                      const errData = await response.json().catch(() => ({}));
                      throw new Error(errData.detail || errData.error || 'Failed to generate interactivities');
                    }

                    const data = await response.json();

                    setPagesData(formatPagesData(data.pagesData));
                    if (data.warnings && data.warnings.length > 0) {
                      toast.success("Interactivities generated with warnings (check console).", { id: "gen-inter" });
                      console.warn("CSV Generation Warnings:\n" + data.warnings.join("\n"));
                    } else {
                      toast.success("Interactivities generated and pages.json updated!", { id: "gen-inter" });
                    }
                  } catch (error: any) {
                    console.error(error);
                    toast.error(error.message || "An error occurred during generation", { id: "gen-inter" });
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </label>

          <label className="flex h-9 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50" title="Upload Media CSV and copy files & update coordinates">
            Upload Media CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = async (event) => {
                  const csvContent = event.target?.result as string;
                  try {
                    const editorApi = resolveEditorApi();
                    toast.loading("Uploading media CSV and copying files...", { id: "gen-media" });
                    const response = await fetch(
                      `${editorApi.baseUrl}/media-csv`,
                      getEditorRequestInit(csvContent),
                    );

                    if (!response.ok) {
                      const errData = await response.json().catch(() => ({}));
                      throw new Error(errData.detail || errData.error || 'Failed to generate media hotspots');
                    }

                    const data = await response.json();

                    setPagesData(formatPagesData(data.pagesData));
                    if (data.warnings && data.warnings.length > 0) {
                      toast.success("Media generated with warnings (check console).", { id: "gen-media" });
                      console.warn("Media Generation Warnings:\n" + data.warnings.join("\n"));
                    } else {
                      toast.success("Media files copied and hotspots updated successfully!", { id: "gen-media" });
                    }
                  } catch (error: any) {
                    console.error(error);
                    toast.error(error.message || "An error occurred during media generation", { id: "gen-media" });
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </label>
          </div>
        </details>
      </div>
    </div>
  );
}
