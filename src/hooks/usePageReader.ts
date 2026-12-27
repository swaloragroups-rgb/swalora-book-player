// ============================================
// usePageReader — Read a book page aloud with word highlighting
// ============================================
// Nothing is pre-generated: replacing the book in public/ is enough. The page
// image is scanned with OCR in the browser (tesseract.js, in a web worker so the
// UI stays smooth) and the text is spoken with window.speechSynthesis. Pages near
// the reader are scanned ahead, and results are saved in the browser. The OCR
// engine comes from a CDN.
// Only chapter text is read (see chapterRules); on other pages the button is hidden.
// ============================================

import { useCallback, useEffect, useRef, useState } from "react";
import { isPhone } from "@/hooks/useResponsive";
import type { Worker } from "tesseract.js";
import { filterPageText, tesseractToLines, type ReadWord } from "@/utils/pageTextFilter";
import { cutAtExercise, isReadablePage, type PageScan } from "@/utils/chapterRules";
import { getBookConfig } from "@/config/book.config";
import { loadTocData } from "@/config/toc.config";
import type { BookLanguage } from "@/types/book.types";
import { getPageImagePath } from "@/utils/pageCalculations";

export type ReaderStatus = "idle" | "loading" | "speaking" | "paused" | "error";

// ---------- OCR ----------

/** Sanskrit pages scan more reliably with the Hindi model alongside. */
const OCR_LANGUAGES: Record<BookLanguage, string[]> = {
  english: ["eng"],
  hindi: ["hin"],
  sanskrit: ["san", "hin"],
};

let workerPromise: Promise<Worker> | null = null;

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import("tesseract.js").then(({ createWorker }) => 
      createWorker(OCR_LANGUAGES[getBookConfig().language]),
    );
    workerPromise.catch(() => (workerPromise = null)); // allow a retry
  }
  return workerPromise;
}

/**
 * Words printed on a coloured highlight are often missed in Devanagari text.
 * Keeping only the brightest channel turns light colours white, ink stays dark.
 */
function whitenHighlights(ctx: CanvasRenderingContext2D): void {
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = Math.max(data[i]!, data[i + 1]!, data[i + 2]!);
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * Finished scans are kept in the browser, so a page is scanned once per device.
 * The image size is part of the key: a replaced page image is scanned again.
 * Raise the version when the text or exercise rules change.
 */
const SCAN_CACHE = "page-scans-v2";

async function openScanCache(): Promise<Cache | null> {
  try {
    for (const name of await caches.keys()) {
      if (name.startsWith("page-scans-") && name !== SCAN_CACHE) await caches.delete(name);
    }
    return await caches.open(SCAN_CACHE);
  } catch {
    return null; // private mode or plain http: just scan every time
  }
}

let scanCachePromise: Promise<Cache | null> | null = null;

async function scanPage(pageNum: number): Promise<PageScan> {
  const { id, language } = getBookConfig();
  const imagePath = getPageImagePath(pageNum);
  const response = await fetch(imagePath); // already in the browser cache
  if (!response.ok) throw new Error(`Page ${pageNum}: image ${response.status}`);
  const blob = await response.blob();

  const cache = await (scanCachePromise ??= openScanCache());
  const key = `${imagePath}?scan=${encodeURIComponent(`${id}-${language}-${blob.size}`)}`;
  const saved = await cache?.match(key).catch(() => undefined);
  if (saved) return (await saved.json()) as PageScan;

  const [worker, bitmap] = await Promise.all([getWorker(), createImageBitmap(blob)]);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  if (language !== "english") whitenHighlights(ctx);
  const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
  const { paragraphs } = filterPageText(tesseractToLines(data), canvas.width, canvas.height);
  const scan = cutAtExercise(paragraphs);
  cache?.put(key, new Response(JSON.stringify(scan))).catch(() => {}); // storage full: fine
  return scan;
}

const scans = new Map<number, Promise<PageScan>>();

function getPageScan(pageNum: number): Promise<PageScan> {
  let scan = scans.get(pageNum);
  if (!scan) {
    scan = scanPage(pageNum);
    scans.set(pageNum, scan);
    scan.catch(() => scans.delete(pageNum)); // allow a retry
  }
  return scan;
}

// ---------- Scan ahead ----------

const SCAN_AHEAD_DELAY = 1500; // let the page images load first
const SCAN_AHEAD_PAGES = 3; // story pages to have ready
const SCAN_AHEAD_LOOK = 10; // how far to look for them

/**
 * Scans the open page and the next story pages in the background, so Play
 * starts right away. Not on phones and slow connections: the scanner is large,
 * and is then loaded when a page is opened.
 */
export function useScanAhead(currentPage: number, totalPages: number) {
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
    const isSlow = connection?.effectiveType && connection.effectiveType !== "4g";
    if (!isSpeechSupported || connection?.saveData || isSlow || isPhone()) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { toc } = await loadTocData();
        const last = Math.min(totalPages, currentPage + SCAN_AHEAD_LOOK);
        let ready = 0;
        for (let page = currentPage; page <= last && ready < SCAN_AHEAD_PAGES; page++) {
          if (cancelled) return;
          if (!(await isReadablePage(page, toc, getPageScan, () => cancelled))) continue;
          if (cancelled) return;
          await getPageScan(page);
          ready++;
        }
      } catch {
        // Offline or a missing image: Play will try again and show the error.
      }
    }, SCAN_AHEAD_DELAY);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentPage, totalPages]);
}

// ---------- Sentences ----------

export interface Sentence {
  text: string;
  wordIds: number[]; // indexes into the flat `words` list
  offsets: number[]; // char offset of each word inside `text`
}

const MAX_SENTENCE_WORDS = 35; // Chrome cuts off very long utterances

function buildSentences(
  paragraphs: ReadWord[][],
  spoken: (word: string) => string = (word) => word,
): { words: ReadWord[]; sentences: Sentence[] } {
  const words: ReadWord[] = [];
  const sentences: Sentence[] = [];

  for (const para of paragraphs) {
    let current: number[] = [];
    const flush = () => {
      if (!current.length) return;
      const offsets: number[] = [];
      let text = "";
      for (const id of current) {
        if (text) text += " ";
        offsets.push(text.length);
        text += spoken(words[id]![0]);
      }
      sentences.push({ text, wordIds: current, offsets });
      current = [];
    };

    for (const w of para) {
      current.push(words.length);
      words.push(w);
      const endsSentence = /[.!?।॥]["'”’)\]]*$/.test(w[0]) && !/^\p{Nd}+[.।]$|^[A-Z]\.$/u.test(w[0]);
      if (endsSentence || current.length >= MAX_SENTENCE_WORDS) flush();
    }
    flush(); // a paragraph always ends a sentence
  }
  return { words, sentences };
}

// ---------- Word timing for voices that don't report words ----------
// Google voices only tell us when an utterance starts. So each sentence is
// spoken in short phrases, cut where a reader would breathe: every phrase start
// is an exact sync point, and inside a phrase words are timed by syllables.

const FIRST_WORD_MS = 100;
const MS_PER_SYLLABLE = 222; // measured: Google हिन्दी at rate 0.9
const MS_PER_DEVANAGARI_LETTER = 152; // measured the same way on Hindi and Sanskrit
const CONJUNCTION = 
  /^(and|but|or|so|because|who|which|that|when|while|where|after|before|if|as|than|और|कि|लेकिन|परंतु|परन्तु|किंतु|मगर|क्योंकि|इसलिए|जो|जिस|जब|तो|तब)$/i;

function splitPhrases(sentence: Sentence): Sentence[] {
  const { text, wordIds, offsets } = sentence;
  const phrases: Sentence[] = [];
  let from = 0;
  const cut = (to: number) => {
    const base = offsets[from]!;
    phrases.push({
      text: text.slice(base, offsets[to] ?? text.length).trim(),
      wordIds: wordIds.slice(from, to),
      offsets: offsets.slice(from, to).map((o) => o - base),
    });
    from = to;
  };
  for (let i = 1; i < wordIds.length; i++) {
    const length = i - from;
    const left = wordIds.length - i;
    const afterComma = /[,;:—–]["'”’)\]]*\s*$/.test(text.slice(0, offsets[i]));
    const word = text.slice(offsets[i], offsets[i + 1]).trim();
    if ((afterComma && length >= 3 && left >= 2) || (CONJUNCTION.test(word) && length >= 6 && left >= 3)) cut(i);
  }
  cut(wordIds.length);
  return phrases;
}

function countSyllables(text: string): number {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z]/g, ""))
    .filter(Boolean)
    .reduce((sum, w) => {
      const spoken = w.replace(/([^aeiouylt])e$|([^l])es$|([^td])ed$/, "$1$2$3"); // silent e
      return sum + Math.max(1, spoken.match(/[aeiouy]+/g)?.length ?? 0);
    }, 0);
}

/** How long the voice needs for `text`. */
function speakingMs(text: string): number {
  if (/\p{Script=Devanagari}/u.test(text)) {
    return (text.normalize("NFC").match(/\p{L}/gu)?.length ?? 0) * MS_PER_DEVANAGARI_LETTER;
  }
  return countSyllables(text) * MS_PER_SYLLABLE;
}

// ---------- Voice ----------

function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  if (voices.length) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const done = () => resolve(synth.getVoices());
    synth.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1000);
  });
}

/**
 * Clearest Indian voice this browser has:
 *   Edge: Neerja / Prabhat (neural) · Chrome: Google हिन्दी, which reads English
 *   with an Indian accent · phones and Mac: their own en-IN voice.
 * Windows' built-in Heera / Ravi sound robotic, so they are only used offline.
 */
function pickVoice(
  voices: SpeechSynthesisVoice[],
  language: BookLanguage,
): SpeechSynthesisVoice | undefined {
  const lang = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
  if (language !== "english") {
    // Edge: Swara (neural) · Chrome: Google हिन्दी · Windows' Hemant / Kalpana offline.
    // Browsers have no Sanskrit voice, so a Hindi one reads it.
    const usable = voices.filter((v) => navigator.onLine || v.localService);
    const hindi = usable.filter((v) => lang(v).startsWith("hi"));
    return (
      (language === "sanskrit" ? usable.find((v) => lang(v).startsWith("sa-")) : undefined) ??
      hindi.find((v) => /natural/i.test(v.name)) ??
      hindi.find((v) => !/hemant|kalpana/i.test(v.name)) ??
      hindi[0]
    );
  }
  const indian = voices.filter((v) => lang(v) === "en-in");
  const neural = indian.filter((v) => /natural/i.test(v.name));
  return (
    neural.find((v) => /neerja/i.test(v.name)) ??
    neural[0] ??
    indian.find((v) => !/heera|ravi/i.test(v.name)) ??
    (navigator.onLine ? voices.find((v) => lang(v) === "hi-in" && /google/i.test(v.name)) : undefined) ??
    indian.find((v) => /heera/i.test(v.name)) ??
    indian[0] ??
    voices.find((v) => lang(v).startsWith("en"))
  );
}

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

function numberWords(n: number): string {
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10)]! + (n % 10 ? ` ${ONES[n % 10]}` : "");
  if (n > 1099 && n < 2000 && n % 100 > 9) {
    return `${numberWords(Math.floor(n / 100))} ${numberWords(n % 100)}`; // years: nineteen thirty six
  }
  const [unit, name] = n < 1000 ? [100, "hundred"] : [1000, "thousand"];
  return `${numberWords(Math.floor(n / unit))} ${name}` + (n % unit ? ` ${numberWords(n % unit)}` : "");
}

/** A Hindi voice would say digits in Hindi, so spell them out in English. */
const spellNumbers = (word: string) =>
  word.replace(/(\d),(?=\d{3})/g, "$1").replace(/(?<![\d.])\d{1,5}(?![\d.]*\d)/g, (d) => numberWords(Number(d)));

export const isSpeechSupported = typeof window !== "undefined" && "speechSynthesis" in window;

// ---------- Hook ----------

export function usePageReader(pageNum: number, isOpen: boolean) {
  const [status, setStatus] = useState<ReaderStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [words, setWords] = useState<ReadWord[]>([]);
  const [sentenceWordIds, setSentenceWordIds] = useState<number[]>([]);
  const [activeWordId, setActiveWordId] = useState<number | null>(null);
  const [available, setAvailable] = useState(false);
  const [checking, setChecking] = useState(false);
  const estimateTimer = useRef<number | undefined>(undefined);
  const pausedRef = useRef(false); // synth.paused stays false for Google voices
  const runId = useRef(0); // invalidates in-flight work when stopped / page changes

  // Is there story text on this page? (decides whether the button shows)
  useEffect(() => {
    setAvailable(false);
    if (!isOpen || !isSpeechSupported) return;
    let alive = true;
    setChecking(true);
    loadTocData()
      .then(({ toc }) => isReadablePage(pageNum, toc, getPageScan, () => !alive))
      .catch(() => false) // no contents data, or the scan failed (offline)
      .then((readable) => {
        if (!alive) return;
        setAvailable(readable);
        setChecking(false);
      });
    return () => {
      alive = false;
      setChecking(false);
    };
  }, [pageNum, isOpen]);

  const clearHighlight = useCallback(() => {
    setSentenceWordIds([]);
    setActiveWordId(null);
  }, []);

  const stop = useCallback(() => {
    runId.current++;
    clearInterval(estimateTimer.current);
    if (isSpeechSupported) window.speechSynthesis.cancel();
    clearHighlight();
    setStatus("idle");
  }, [clearHighlight]);

  const play = useCallback(async () => {
    const id = ++runId.current;
    pausedRef.current = false;
    clearInterval(estimateTimer.current);
    setError(null);
    if (!isSpeechSupported) {
      setError("Read-aloud is not available in this browser.");
      setStatus("error");
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    synth.speak(new SpeechSynthesisUtterance("")); // Safari only allows speech started by a tap
    setStatus("loading");

    let paragraphs: ReadWord[][];
    try {
      ({ paragraphs } = await getPageScan(pageNum));
    } catch {
      if (id !== runId.current) return;
      setError("Could not scan this page.");
      setStatus("error");
      return;
    }
    // Online voices are listed late, so choose only after the scan.
    const { language } = getBookConfig();
    const voice = pickVoice(await waitForVoices(), language);
    if (id !== runId.current) return;

    if (!voice && language !== "english") {
      setError("No Hindi voice here. Please use Chrome or Edge.");
      setStatus("error");
      return;
    }

    const readsEnglishInHindi = language === "english" && !!voice && /^hi/i.test(voice.lang);
    const built = buildSentences(paragraphs, readsEnglishInHindi ? spellNumbers : undefined);
    setWords(built.words);
    if (!built.sentences.length) {
      setError("No readable text on this page.");
      setStatus("error");
      return;
    }

    const estimateWords = !!voice && !voice.localService && /google/i.test(voice.name);
    const parts = estimateWords ? built.sentences.flatMap(splitPhrases) : built.sentences;
    parts.forEach((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence.text);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? "en-IN";
      u.rate = 0.9;
      // Highlight the last word that starts at or before the spoken character.
      const highlightAt = (charIndex: number) => {
        let k = 0;
        while (k + 1 < sentence.offsets.length && sentence.offsets[k + 1]! <= charIndex) k++;
        setActiveWordId(sentence.wordIds[k] ?? null);
      };
      u.onstart = () => {
        if (id !== runId.current) return;
        setSentenceWordIds(sentence.wordIds);
        highlightAt(0);
        clearInterval(estimateTimer.current);
        if (!estimateWords) return;
        const starts = sentence.offsets.map(
          (o) => FIRST_WORD_MS + speakingMs(sentence.text.slice(0, o)),
        );
        let elapsed = 0;
        let last = performance.now();
        estimateTimer.current = window.setInterval(() => {
          const now = performance.now();
          if (!pausedRef.current) elapsed += now - last;
          last = now;
          let k = 0;
          while (k + 1 < starts.length && starts[k + 1]! <= elapsed) k++;
          setActiveWordId(sentence.wordIds[k] ?? null);
        }, 50);
      };
      u.onboundary = (e) => {
        if (id !== runId.current || e.name !== "word") return;
        clearInterval(estimateTimer.current); // real positions beat the estimate
        highlightAt(e.charIndex);
      };
      if (i === parts.length - 1) {
        u.onend = () => {
          if (id !== runId.current) return;
          clearInterval(estimateTimer.current);
          clearHighlight();
          setStatus("idle");
        };
      }
      u.onerror = (e) => {
        if (id !== runId.current || e.error === "canceled" || e.error === "interrupted") return;
        clearInterval(estimateTimer.current);
        setError("Speech playback failed.");
        clearHighlight();
        setStatus("error");
      };
      synth.speak(u);
    });
    setStatus("speaking");
  }, [pageNum, clearHighlight]);

  const pause = useCallback(() => {
    window.speechSynthesis.pause();
    pausedRef.current = true;
    setStatus("paused");
  }, []);

  const resume = useCallback(() => {
    window.speechSynthesis.resume();
    pausedRef.current = false;
    setStatus("speaking");
  }, []);

  // Voices load asynchronously in some browsers; touching getVoices() early primes them.
  useEffect(() => {
    if (isSpeechSupported) window.speechSynthesis.getVoices();
  }, []);

  // Stop when the page changes or the component unmounts.
  useEffect(() => stop, [pageNum, stop]);

  return { available, checking, status, error, words, sentenceWordIds, activeWordId, play, stop, pause, resume };
}
