import { useEffect, useRef } from "react";

// A window has its own history entry, so "back" closes it. When it is closed in
// another way, that entry must go too, and history.back() works with a delay.
let timer = 0; // the entry of a closed window is about to go
let isGoingBack = false; // history.back() was called, its popstate is still to come
const waiting = new Set<() => void>();

function removeEntry() {
  timer = 0;
  if (!history.state?.window) return;
  isGoingBack = true;
  window.addEventListener(
    "popstate",
    () => {
      isGoingBack = false;
      const next = [...waiting];
      waiting.clear();
      next.forEach((open) => open());
    },
    { once: true },
  );
  history.back();
}

/** While `isOpen`, the browser's back button closes the window instead of leaving the book. */
export function useBackToClose(isOpen: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!isOpen) return;
    let hasEntry = false;
    const onPop = () => {
      hasEntry = false;
      closeRef.current();
    };
    const open = () => {
      if (timer) {
        // One window opens another (contents → video): take over its entry.
        window.clearTimeout(timer);
        timer = 0;
      } else {
        history.pushState({ ...history.state, window: true }, "");
      }
      hasEntry = true;
      window.addEventListener("popstate", onPop);
    };
    if (isGoingBack) waiting.add(open);
    else open();
    return () => {
      waiting.delete(open);
      window.removeEventListener("popstate", onPop);
      if (hasEntry) timer = window.setTimeout(removeEntry);
    };
  }, [isOpen]);
}
