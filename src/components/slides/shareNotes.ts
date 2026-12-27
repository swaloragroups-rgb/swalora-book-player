import { toast } from "sonner";
import { getBookConfig } from "@/config/book.config";
import { getTocData } from "@/config/toc.config";
import { useBookStore } from "@/store/useBookStore";

/** "Class 8 - Chapter 2 - 27 Dec". What is not known is left out. */
export function notesName(): string {
  const page = useBookStore.getState().currentPage;
  const chapter = getTocData().toc.findLast((entry) => !entry.isUnitHeader && entry.page <= page);
  const number = chapter?.title.match(/^\s*(\d+)/)?.[1];
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return [getBookConfig().class, number && `Chapter ${number}`, date].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]/g, " ");
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Opens the phone's share menu (WhatsApp, …); without one, downloads the file. */
export async function giveFile(file: File, share: boolean): Promise<void> {
  const data = { files: [file], title: file.name };
  if (!share || !navigator.canShare?.(data)) return download(file);
  try {
    await navigator.share(data);
  } catch (error) {
    const { name } = error as DOMException;
    if (name === "AbortError") return; // closed by the user
    // Making the PDF took longer than a tap counts for: ask for another one.
    if (name === "NotAllowedError") {
      toast("The PDF is ready", {
        duration: 30_000,
        action: { label: "Share", onClick: () => void navigator.share(data).catch((e: DOMException) => e.name !== "AbortError" && download(file)) },
      });
    } else download(file);
  }
}
