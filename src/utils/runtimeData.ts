/**
 * Fetch and parse a runtime JSON data file, failing fast with a clear message
 * if an HTML SPA fallback (e.g. `<!doctype html>`) is returned instead of JSON.
 * A book may leave out files that have a `whenMissing` value.
 */
export async function fetchBookDataJson<T>(relativePath: string, fileLabel: string, whenMissing?: T): Promise<T> {
  const response = await fetch(relativePath, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  if (response.status === 404 && whenMissing !== undefined) return whenMissing;
  if (!response.ok) {
    throw new Error(`Failed to load ${fileLabel} (${response.status})`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const rawText = await response.text();
  const trimmed = rawText.trimStart();

  if (contentType.includes("text/html") || trimmed.startsWith("<")) {
    if (whenMissing !== undefined) return whenMissing; // how some servers answer for a missing file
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
