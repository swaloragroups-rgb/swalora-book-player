import { useState } from "react";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  spinner?: boolean;
  onChange: (value: number) => void;
  className?: string;
}

/** Number input that allows half-typed values: valid ones apply at once, the rest are corrected on blur. */
export default function NumberField({ label, value, min, max, step = 1, spinner = true, onChange, className = "" }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  const correct = (raw: string) => Math.min(max, Math.max(min, Math.round(Number(raw) / step) * step));

  return (
    <input
      type="number"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={draft ?? value}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        if (raw !== "" && correct(raw) === Number(raw)) onChange(Number(raw));
      }}
      onBlur={() => {
        if (draft && correct(draft) !== value) onChange(correct(draft));
        setDraft(null);
      }}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      className={`${spinner ? "" : "no-spinner"} ${className}`}
    />
  );
}
