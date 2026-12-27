import { lazy, Suspense } from "react";
import { HashRouter, Navigate, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { Toaster } from "sonner";
import Player from "./Player";
import ErrorBoundary from "@/components/layout/ErrorBoundary";

// Tool for making books: only on the developer's computer, never in the published player.
const Editor = import.meta.env.DEV ? lazy(() => import("@/editor/Editor")) : null;

export default function App() {
  return (
    <ErrorBoundary>
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "var(--font-sans)" } }} />
      <HashRouter>
        <Routes>
          <Route path="/" element={<PlayerRoute />} />
          {/* Also the address inside QR codes: #/page/19?open=quiz-2 */}
          <Route path="/page/:page" element={<PlayerRoute />} />
          {Editor && <Route path="/edit" element={<Suspense><Editor /></Suspense>} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  );
}

function PlayerRoute() {
  const { page } = useParams();
  const [search] = useSearchParams();
  const open = search.get("open") ?? undefined;
  return <Player key={`${page}/${open}`} startPage={Number(page) || undefined} openItemId={open} />;
}
