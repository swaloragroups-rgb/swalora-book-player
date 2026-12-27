// ============================================
// Saving in this browser
// ============================================
// Small things (last page, bookmarks) → localStorage.
// Highlights, notes and slides → IndexedDB, which has far more room.
// If saving fails the reader is told, once per visit.
// ============================================

import { toast } from "sonner";
import { STORAGE_PREFIX } from "./constants";

const buildKey = (key: string) => `${STORAGE_PREFIX}_${key}`;

let warned = false;
function reportSaveError(error: unknown): void {
  console.error("[Storage] Save failed:", error);
  if (warned) return;
  warned = true;
  toast.error("Your work could not be saved on this device", {
    description: "The storage is full or blocked. Free some space, or leave private browsing.",
    duration: 15_000,
  });
}

export function getStorageItem<T>(key: string, defaultValue: T, prefix = STORAGE_PREFIX): T {
  try {
    const raw = localStorage.getItem(`${prefix}_${key}`);
    return raw === null ? defaultValue : (JSON.parse(raw) as T);
  } catch {
    return defaultValue;
  }
}

export function setStorageItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(buildKey(key), JSON.stringify(value));
  } catch (error) {
    reportSaveError(error);
  }
}

export function removeStorageItem(key: string): void {
  try {
    localStorage.removeItem(buildKey(key));
  } catch {
    // blocked storage: nothing was saved either
  }
}

// ---------- IndexedDB ----------

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("book-player", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("kv");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    dbPromise.catch(() => (dbPromise = null)); // allow a retry
  }
  return dbPromise;
}

export async function getDbItem<T>(key: string, defaultValue: T): Promise<T> {
  const fullKey = buildKey(key); // before waiting: the book may change meanwhile
  try {
    const db = await openDb();
    return await new Promise<T>((resolve, reject) => {
      const request = db.transaction("kv").objectStore("kv").get(fullKey);
      request.onsuccess = () => resolve((request.result as T | undefined) ?? defaultValue);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn("[Storage] Read failed:", error);
    return defaultValue;
  }
}

/** Resolves to true once the value is safely stored. */
export async function setDbItem<T>(key: string, value: T): Promise<boolean> {
  const fullKey = buildKey(key);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(value, fullKey);
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch (error) {
    reportSaveError(error);
    return false;
  }
}
