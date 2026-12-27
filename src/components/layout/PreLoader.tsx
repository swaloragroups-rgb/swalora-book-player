import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Shown at least this long, counted from the start of loading. Slow connections have used it up already, so they do not wait longer. */
const SHOWN_MS = 3000;

/** Publisher's logo until the first page is on screen. The same as in index.html, which shows it before the program is there. */
export default function PreLoader({ isDone }: { isDone: boolean }) {
  const [wasSeen, setWasSeen] = useState(() => performance.now() >= SHOWN_MS);
  useEffect(() => {
    const timer = window.setTimeout(() => setWasSeen(true), SHOWN_MS - performance.now());
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {!(isDone && wasSeen) && (
        <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="boot" role="status">
          <img src="./img/main-logo.webp" alt="" />
          <i />
          <span>Opening your book…</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
