type RuntimeWindow = Window & {
  __BOOK_CONFIG__?: unknown;
  __BOOK_TOC__?: unknown;
  __BOOK_PAGES__?: unknown;
  __bookDataScriptPromises__?: Record<string, Promise<void>>;
};

export function isFileProtocol(): boolean {
  return typeof window !== "undefined" && window.location.protocol === "file:";
}

function getRuntimeWindow(): RuntimeWindow {
  return window as RuntimeWindow;
}

export async function loadBookDataScript(relativePath: string): Promise<void> {
  const runtimeWindow = getRuntimeWindow();
  runtimeWindow.__bookDataScriptPromises__ ??= {};

  if (!runtimeWindow.__bookDataScriptPromises__[relativePath]) {
    runtimeWindow.__bookDataScriptPromises__[relativePath] = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = relativePath;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${relativePath}`));
      document.head.appendChild(script);
    });
  }

  return runtimeWindow.__bookDataScriptPromises__[relativePath]!;
}

export function getRuntimeBookConfig<T>(): T {
  return getRuntimeWindow().__BOOK_CONFIG__ as T;
}

export function getRuntimeBookToc<T>(): T {
  return getRuntimeWindow().__BOOK_TOC__ as T;
}

export function getRuntimeBookPages<T>(): T {
  return getRuntimeWindow().__BOOK_PAGES__ as T;
}

/**
 * Fetch and parse a runtime JSON data file, failing fast with a clear message
 * if an HTML SPA fallback (e.g. `<!doctype html>`) is returned instead of JSON.
 */
export async function fetchBookDataJson<T>(relativePath: string, fileLabel: string): Promise<T> {
  const response = await fetch(relativePath, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to load ${fileLabel} (${response.status})`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const rawText = await response.text();
  const trimmed = rawText.trimStart();

  if (contentType.includes("text/html") || trimmed.startsWith("<")) {
    throw new Error(
      `Invalid JSON in ${fileLabel}: received HTML instead of JSON. Ensure data files exist in public/data/.`,
    );
  }

  try {
    return JSON.parse(rawText) as T;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON in ${fileLabel}: ${detail}`);
  }
}
