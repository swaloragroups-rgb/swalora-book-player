// ============================================
// ClassTools — stopwatch and countdown timer
// ============================================
import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { create } from "zustand";
import { useUIStore } from "@/store/useUIStore";

const TABS = ["Stopwatch", "Timer"] as const;

export default function ClassTools() {
  const { isTimerOpen, set } = useUIStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Stopwatch");
  if (!isTimerOpen) return null;
  return (
    <section aria-label="Stopwatch and timer" className="fixed right-[calc(var(--safe-r)+12px)] top-[calc(var(--top-h)+var(--safe-t)+8px)] z-[83] w-72 rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
      <header className="flex items-center gap-1 pl-3">
        <div role="tablist" className="flex flex-1 gap-1">
          {TABS.map((name) => (
            <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)} className={`h-11 rounded-lg px-3 text-sm font-semibold ${tab === name ? "bg-brand-100 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}>{name}</button>
          ))}
        </div>
        <button type="button" onClick={() => set({ isTimerOpen: false })} aria-label="Close" className="flex h-14 w-12 items-center justify-center rounded-xl hover:bg-slate-100"><X size={20} /></button>
      </header>
      {/* Both stay in place, so a running timer goes on behind the other tab. */}
      <div className="px-4 pb-4 pt-2">
        <div hidden={tab !== "Stopwatch"}><Stopwatch /></div>
        <div hidden={tab !== "Timer"}><Timer /></div>
      </div>
    </section>
  );
}

const BIG = "flex h-14 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-500 font-semibold text-white hover:bg-brand-600 disabled:opacity-40";
const PLAIN = "flex h-14 items-center justify-center rounded-xl border border-slate-300 px-3 font-semibold hover:bg-slate-50";

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((at) => {
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      tone.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.3);
      tone.connect(gain).connect(ctx.destination);
      tone.start(ctx.currentTime + at);
      tone.stop(ctx.currentTime + at + 0.3);
    });
    window.setTimeout(() => void ctx.close(), 1500);
  } catch {
    // no sound: the display still turns red
  }
}

function Timer() {
  const [length, setLength] = useState(60);
  const [left, setLeft] = useState(60);
  const [endsAt, setEndsAt] = useState<number | null>(null);

  useEffect(() => {
    if (endsAt === null) return;
    // Counted from the clock, so a slow tab does not lose time.
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        setEndsAt(null);
        beep();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [endsAt]);

  const choose = (seconds: number) => {
    setLength(seconds);
    setLeft(seconds);
    setEndsAt(null);
  };
  return (
    <>
      <p role="timer" className={`text-center text-6xl font-bold tabular-nums ${left === 0 ? "text-red-600" : ""}`}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </p>
      <div className="my-3 grid grid-cols-4 gap-1.5">
        {[1, 2, 5, 10].map((m) => (
          <button key={m} type="button" aria-pressed={length === m * 60} onClick={() => choose(m * 60)} className={`h-12 rounded-lg text-sm font-semibold ${length === m * 60 ? "bg-brand-100 text-brand-700" : "bg-slate-100 hover:bg-slate-200"}`}>{m} min</button>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" disabled={left === 0} onClick={() => setEndsAt(endsAt === null ? Date.now() + left * 1000 : null)} className={BIG}>
          {endsAt === null ? <><Play size={20} /> Start</> : <><Pause size={20} /> Pause</>}
        </button>
        <button type="button" onClick={() => choose(length)} aria-label="Reset" title="Reset" className={PLAIN}><RotateCcw size={20} /></button>
      </div>
    </>
  );
}

/** Kept outside the window, so the time goes on when it is closed. */
const useStopwatch = create<{ startedAt: number | null; before: number }>(() => ({ startedAt: null, before: 0 }));

/** 65000 → "1:05"; from one hour "1:01:05". */
function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(seconds % 60)}`;
}

function Stopwatch() {
  const { startedAt, before } = useStopwatch();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (startedAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [startedAt]);

  const elapsed = before + (startedAt === null ? 0 : Math.max(0, now - startedAt));
  const toggle = () =>
    useStopwatch.setState(
      startedAt === null ? { startedAt: Date.now() } : { startedAt: null, before: before + Date.now() - startedAt },
    );
  return (
    <>
      <p role="timer" aria-label="Stopwatch" className={`mb-3 text-center font-bold tabular-nums ${elapsed < 3_600_000 ? "text-6xl" : "text-5xl"}`}>{formatTime(elapsed)}</p>
      <div className="flex gap-2">
        <button type="button" onClick={toggle} className={BIG}>
          {startedAt === null ? <><Play size={20} /> {before ? "Continue" : "Start"}</> : <><Pause size={20} /> Stop</>}
        </button>
        <button type="button" onClick={() => useStopwatch.setState({ startedAt: null, before: 0 })} aria-label="Reset stopwatch" title="Reset" className={PLAIN}><RotateCcw size={20} /></button>
      </div>
    </>
  );
}
