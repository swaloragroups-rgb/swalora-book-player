// ============================================
// AudioPlayer — Inline audio player for page audio items
// ============================================
// Compact play/pause button with a progress bar.
// Auto-stops when navigating away from the page.
// Uses native HTML5 <audio> element.
// ============================================

import { useState, useRef, useEffect, useCallback } from "react";
import type { CSSProperties, ChangeEvent, MouseEvent, PointerEvent } from "react";
import { X, Play, Pause, Volume2 } from "lucide-react";

interface AudioPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  link: string;
  title: string;
  rect?: DOMRect;
}

const PLAYER_FALLBACK_WIDTH = 360;
const PLAYER_FALLBACK_HEIGHT = 88;
const VIEWPORT_MARGIN = 8;

function resolveMediaSrc(link: string) {
  if (/^(https?:|data:|blob:)/i.test(link) || link.startsWith("/")) return link;
  return `./${link}`;
}

function clampPlayerPosition(
  x: number,
  y: number,
  width = PLAYER_FALLBACK_WIDTH,
  height = PLAYER_FALLBACK_HEIGHT,
) {
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);

  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, x), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, y), maxY),
  };
}

function getInitialPlayerPosition(rect?: DOMRect) {
  if (rect) {
    return clampPlayerPosition(rect.left, rect.bottom + 10);
  }

  return clampPlayerPosition(
    window.innerWidth / 2 - PLAYER_FALLBACK_WIDTH / 2,
    window.innerHeight - PLAYER_FALLBACK_HEIGHT - 80,
  );
}

function isInteractiveDragTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return !!target.closest("button, input, audio");
}

export default function AudioPlayer({
  isOpen,
  onClose,
  link,
  title,
  rect,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const [position, setPosition] = useState(() => getInitialPlayerPosition(rect));
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const playAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioError) return;

    if (audio.ended) {
      audio.currentTime = 0;
      setCurrentTime(0);
    }

    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [audioError]);

  const pauseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    setAudioError(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [link]);

  useEffect(() => {
    if (isOpen) {
      setPosition(getInitialPlayerPosition(rect));
    }
  }, [isOpen, link, rect]);

  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => {
      setPosition((current) => clampPlayerPosition(current.x, current.y));
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen]);

  // Stop audio when closed / navigating away
  useEffect(() => {
    if (!isOpen && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [isOpen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const togglePlay = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused || audio.ended) {
      playAudio();
    } else {
      pauseAudio();
    }
  }, [playAudio, pauseAudio]);

  const handleClose = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    onClose();
  }, [onClose]);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      const nextDuration = Number.isFinite(audioRef.current.duration)
        ? audioRef.current.duration
        : 0;
      setDuration(nextDuration);
    }
  }, []);

  const handleEnded = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const handleSeekChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const audio = audioRef.current;
      if (!audio || !duration) return;

      const seekTime = Number(e.target.value);
      audio.currentTime = seekTime;
      setCurrentTime(seekTime);
    },
    [duration],
  );

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (isInteractiveDragTarget(e.target)) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      dragOffsetRef.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      };
      setIsDragging(true);
    },
    [position],
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;

      const { offsetWidth, offsetHeight } = e.currentTarget;
      setPosition(
        clampPlayerPosition(
          e.clientX - dragOffsetRef.current.x,
          e.clientY - dragOffsetRef.current.y,
          offsetWidth,
          offsetHeight,
        ),
      );
    },
    [isDragging],
  );

  const stopDragging = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  }, []);

  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!isOpen) return null;
  const popupStyle: CSSProperties = {
    left: position.x,
    top: position.y,
    touchAction: "none",
  };

  return (
    <div
      className="fixed z-9998 animate-fade-in"
      style={popupStyle}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
    >
      <div
        className={`flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-2xl border border-gray-200/60 backdrop-blur-md min-w-[320px] max-w-[420px] ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Audio icon */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-brand-600 text-white shadow-md">
          <Volume2 size={18} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <p className="text-sm font-semibold text-gray-800 truncate mb-1.5">
            {title}
          </p>

          {audioError ? (
            <p className="text-xs text-red-500">Audio file not found</p>
          ) : (
            <>
              {/* Seek bar */}
              <input
                type="range"
                min={0}
                max={duration || 0}
                step="0.01"
                value={Math.min(currentTime, duration || currentTime)}
                onChange={handleSeekChange}
                disabled={!duration}
                aria-label="Audio seek position"
                className="audio-seek-slider h-3 w-full cursor-pointer appearance-none bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  background: `linear-gradient(to right, var(--color-brand-500) ${progress}%, #e5e7eb ${progress}%)`,
                }}
              />

              {/* Time */}
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-gray-400 tabular-nums">
                  {formatTime(currentTime)}
                </span>
                <span className="text-[10px] text-gray-400 tabular-nums">
                  {duration > 0 ? formatTime(duration) : "--:--"}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Play/Pause button */}
        {!audioError && (
          <button
            type="button"
            onClick={togglePlay}
            onPointerDown={(e) => e.stopPropagation()}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all active:scale-90 ${
              isPlaying
                ? "bg-brand-100 text-brand-600 hover:bg-brand-200"
                : "bg-gray-100 text-gray-700 hover:bg-brand-100 hover:text-brand-600"
            }`}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}

        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          onPointerDown={(e) => e.stopPropagation()}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-400 transition-all hover:bg-red-100 hover:text-red-500 active:scale-90"
          title="Close"
        >
          <X size={14} />
        </button>

        {/* Hidden audio element */}
        <audio
          ref={audioRef}
          src={resolveMediaSrc(link)}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onCanPlay={() => setAudioError(false)}
          onError={() => {
            setAudioError(true);
            setIsPlaying(false);
          }}
          preload="metadata"
        />
      </div>
    </div>
  );
}
