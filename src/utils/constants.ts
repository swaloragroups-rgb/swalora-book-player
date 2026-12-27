// ============================================
// App-wide Constants
// ============================================

/** Prefix of everything saved in this browser. Set when a book opens. */
export let STORAGE_PREFIX = "ebook_default";

export function initStoragePrefix(bookId: string): void {
  STORAGE_PREFIX = `ebook_${bookId}`;
}

/** Page width / height. Set when a book opens. */
export let PAGE_ASPECT_RATIO = 1305 / 1710;

export function initPageAspectRatio(width: number, height: number): void {
  PAGE_ASPECT_RATIO = width / height;
}
