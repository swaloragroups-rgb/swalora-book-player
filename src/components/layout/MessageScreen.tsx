import type { ReactNode } from "react";
import { BookX } from "lucide-react";

export default function MessageScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center" role="alert">
      <BookX size={48} className="text-slate-500" />
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="max-w-md text-slate-700">{children}</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => location.reload()} className="h-12 rounded-xl bg-brand-500 px-5 font-semibold text-white">Try again</button>
      </div>
    </main>
  );
}
