// ============================================
// AudioPlayer — sound of a page
// ============================================
// Phones: one line above the toolbar, which the page makes room for (--audio-h).
// Larger screens: a small window near the icon that can be dragged away.
// It goes on when the page is turned or the phone is turned.
// ============================================
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Pause, Play, Repeat, RefreshCw, X } from "lucide-react";
import { bookUrl } from "@/config/paths";
import { useResponsive } from "@/hooks/useResponsive";

const RATES = [0.75, 1, 1.25];
/** Size of the window; it grows with the text on large screens. */
const size = () => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return { w: 23.75 * rem, h: 6 * rem };
};

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const onScreen = (x: number, y: number) => ({
  x: Math.max(8, Math.min(x, innerWidth - size().w - 8)),
  y: Math.max(8, Math.min(y, innerHeight - size().h - 8)),
});

interface AudioPlayerProps {
  link: string;
  title: string;
  /** The icon that was tapped. */
  rect?: DOMRect;
  onClose: () => void;
}

export default function AudioPlayer({ link, title, rect, onClose }: AudioPlayerProps) {
  const { isMobile } = useResponsive();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  /** The part to repeat: null, only its start [a], or both ends [a, b]. */
  const [part, setPart] = useState<[number] | [number, number] | null>(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(() => (rect ? onScreen(rect.left, rect.bottom + 10) : onScreen((innerWidth - size().w) / 2, innerHeight - size().h - 80)));
  const grab = useRef<{ x: number; y: number } | null>(null);

  // Play at once: the reader has already tapped the icon.
  useEffect(() => {
    const audio = audioRef.current!;
    void audio.play().catch(() => {});
    const onResize = () => setAt((p) => onScreen(p.x, p.y));
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      audio.pause();
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current!;
    if (audio.paused) void audio.play().catch(() => {});
    else audio.pause();
  };
  const retry = () => {
    setFailed(false);
    audioRef.current!.load();
    toggle();
  };
  /** First tap: start of the part. Second: end, and it repeats. Third: normal again. */
  const markPart = () =>
    setPart((p) => {
      const now = audioRef.current!.currentTime;
      if (!p) return [now];
      return p.length === 1 && now > p[0] + 0.5 ? [p[0], now] : null;
    });
  const changeRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length]!;
    setRate(next);
    audioRef.current!.playbackRate = next;
  };

  const partLabel = !part ? "" : part.length === 1 ? "Set end" : `${formatTime(part[0])}–${formatTime(part[1])}`;
  const progress = duration ? (time / duration) * 100 : 0;
  const small = "flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold tabular-nums";
  const drag = isMobile
    ? {}
    : {
        onPointerDown: (e: PointerEvent<HTMLElement>) => {
          if ((e.target as Element).closest("button, input")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = { x: e.clientX - at.x, y: e.clientY - at.y };
        },
        onPointerMove: (e: PointerEvent) => grab.current && setAt(onScreen(e.clientX - grab.current.x, e.clientY - grab.current.y)),
        onPointerUp: () => (grab.current = null),
        onPointerCancel: () => (grab.current = null),
      };

  return (
    <section
      aria-label={title}
      data-audio
      className={`fixed z-[45] flex items-center gap-1 border border-slate-200 bg-white text-slate-700 shadow-xl ${
        isMobile
          ? "left-[var(--side-w)] right-0 bottom-[calc(var(--bar-h)+var(--safe-b)+4px)] mx-auto h-[52px] w-[min(560px,calc(100vw-var(--side-w)-12px))] rounded-xl px-1"
          : "cursor-grab touch-none rounded-2xl p-2"
      }`}
      style={isMobile ? undefined : { left: at.x, top: at.y, width: "23.75rem" }}
      {...drag}
    >
      <audio
        ref={audioRef}
        src={bookUrl(link)}
        onTimeUpdate={(e) => {
          const audio = e.currentTarget;
          if (part?.[1] !== undefined && audio.currentTime >= part[1]) audio.currentTime = part[0];
          setTime(audio.currentTime);
        }}
        onLoadedMetadata={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setFailed(true)}
      />
      {failed ? (
        <>
          <p role="alert" className="min-w-0 flex-1 px-2 text-sm font-medium text-red-700">Sound did not load. Check the internet.</p>
          <button type="button" onClick={retry} className={`${small} bg-brand-500 px-3 text-white`}><RefreshCw size={15} /> Retry</button>
        </>
      ) : (
        <>
          <button type="button" onClick={toggle} title={isPlaying ? "Pause" : "Play"} aria-label={isPlaying ? "Pause" : "Play"} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
            {isPlaying ? <Pause size={19} /> : <Play size={19} />}
          </button>
          <div className="min-w-0 flex-1 px-1">
            {!isMobile && <p className="truncate text-sm font-semibold text-slate-900">{title}</p>}
            <input
              type="range"
              min={0}
              max={duration || 0}
              step="0.01"
              value={Math.min(time, duration || time)}
              onChange={(e) => {
                audioRef.current!.currentTime = Number(e.target.value);
                setTime(Number(e.target.value));
              }}
              disabled={!duration}
              aria-label="Audio seek position"
              className="audio-seek-slider block w-full cursor-pointer appearance-none"
              style={{ background: `linear-gradient(to right, var(--color-brand-500) ${progress}%, #e5e7eb ${progress}%)` }}
            />
            <span className="mt-1 block text-xs tabular-nums text-slate-600">{formatTime(time)} / {duration ? formatTime(duration) : "--:--"}</span>
          </div>
          <button type="button" onClick={markPart} aria-pressed={part?.length === 2} aria-label="Repeat a part" title="Repeat a part: tap at its start, then at its end" className={`${small} ${part ? "bg-brand-100 text-brand-700" : "hover:bg-slate-100"}`}>
            <Repeat size={16} />{partLabel}
          </button>
          <button type="button" onClick={changeRate} title="Speed" aria-label={`Speed ${rate}`} className={`${small} hover:bg-slate-100`}>{rate}x</button>
        </>
      )}
      <button type="button" onClick={onClose} title="Close" aria-label="Close sound" className={`${small} hover:bg-slate-100`}><X size={18} /></button>
    </section>
  );
}
