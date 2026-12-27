import type { ReactNode } from "react";

/** Button of the bottom toolbar. Its size follows the theme (--btn). */
export default function BarButton({ id, title, active, onClick, children }: {
  id?: string;
  title: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-[var(--btn)] w-[var(--btn)] shrink-0 items-center justify-center rounded-xl transition-colors [&_svg]:h-[calc(var(--btn)*0.48)] [&_svg]:w-[calc(var(--btn)*0.48)] ${
        active ? "bg-[var(--theme-active-soft)] text-[var(--theme-active-strong)]" : "text-slate-700 hover:bg-[var(--theme-color-soft)] hover:text-[var(--theme-color-contrast)]"
      }`}
    >
      {children}
    </button>
  );
}
