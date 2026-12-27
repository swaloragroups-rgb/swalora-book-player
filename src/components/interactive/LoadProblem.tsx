import { RefreshCw, WifiOff } from "lucide-react";

/** Shown in place of a video or activity that did not load. */
export default function LoadProblem({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex h-full min-h-44 flex-col items-center justify-center gap-3 bg-white p-6 text-center text-slate-800">
      <WifiOff size={36} className="text-slate-500" />
      <p className="font-medium">{what} did not load. Check the internet and try again.</p>
      <button type="button" onClick={onRetry} className="flex h-12 items-center gap-2 rounded-xl bg-brand-500 px-5 font-semibold text-white">
        <RefreshCw size={18} /> Retry
      </button>
    </div>
  );
}
