function isLocalHelperHost(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost";
}

export function canOpenHotspotEditor(): boolean {
  return isLocalHelperHost();
}

export function resolveEditorApi(): {
  baseUrl: string;
  headers: Record<string, string>;
} {
  if (!isLocalHelperHost()) {
    throw new Error("Edit mode works only through the local downloaded-book helper");
  }

  return {
    baseUrl: "/local-api",
    headers: {
      "Content-Type": "application/json",
    },
  };
}
