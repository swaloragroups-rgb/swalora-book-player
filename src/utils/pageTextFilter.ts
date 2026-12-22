// ============================================
// pageTextFilter — turn raw OCR output into "readable main text"
// ============================================
// Used by the read-aloud hook on the OCR result of a page image.
//
// What gets dropped:
//   • low-confidence words (OCR noise from illustrations)
//   • tokens without letters/digits ( |  /  —  = … )
//   • isolated fragments far from the text column (image labels, art)
//   • tiny text (footers, copyright) and lone numbers (page numbers)
// What is kept: headings, body paragraphs, questions, speech bubbles —
// grouped into regions and ordered top→bottom, left→right.
// ============================================

export interface OcrWord {
  text: string;
  conf: number; // 0-100
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrLine {
  words: OcrWord[];
}

/** [text, x%, y%, w%, h%] — position as a percentage of the page. */
export type ReadWord = [string, number, number, number, number];

export interface PageReading {
  paragraphs: ReadWord[][];
}

const MIN_WORD_CONF = 55;
const MIN_RUN_CONF = 75;
const GAP_FACTOR = 2.5; // horizontal gap (× text height) that splits a line into runs

interface Run {
  words: OcrWord[];
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  h: number; // median word height
}

const DEVANAGARI = /\p{Script=Devanagari}/u;
const MIN_DEVANAGARI_CONF = 15; // correct Hindi / Sanskrit words often score low

const hasAlnum = (s: string) => /[\p{L}\p{N}]/u.test(s);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};

function makeRun(words: OcrWord[]): Run {
  return {
    words,
    x0: Math.min(...words.map((w) => w.x0)),
    x1: Math.max(...words.map((w) => w.x1)),
    y0: Math.min(...words.map((w) => w.y0)),
    y1: Math.max(...words.map((w) => w.y1)),
    h: median(words.map((w) => w.y1 - w.y0)),
  };
}

function splitLineIntoRuns(line: OcrLine): Run[] {
  const isDevanagari = line.words.some((w) => DEVANAGARI.test(w.text));
  // In a well-read Devanagari line, trust low-scoring words too.
  const lineConf = median(line.words.map((w) => w.conf));
  const minConf = (text: string) =>
    lineConf >= MIN_RUN_CONF && /^\P{L}*(\p{Script=Devanagari}\P{L}*){2,}$/u.test(text)
      ? MIN_DEVANAGARI_CONF
      : MIN_WORD_CONF;

  const tokens: OcrWord[] = [];
  for (const w of [...line.words].sort((a, b) => a.x0 - b.x0)) {
    let text = w.text.trim();
    if (isDevanagari) {
      text = text.normalize("NFC").replace(/\|\|/g, "॥").replace(/\|/g, "।");
      // A danda standing alone ends the sentence of the word before it.
      const prev = tokens[tokens.length - 1];
      if (prev && /^[।॥!?]+$/.test(text)) {
        prev.text += text;
        prev.x1 = Math.max(prev.x1, w.x1);
        continue;
      }
    } else if (/^[|\]\[l1]$/.test(text) && w.conf >= 75 && line.words.length > 1) {
      text = "I"; // OCR frequently reads the pronoun "I" as a bar or bracket.
    }
    tokens.push({ ...w, text });
  }
  const words = tokens.filter((w) => w.text && w.conf >= minConf(w.text) && hasAlnum(w.text));
  if (!words.length) return [];

  const lineH = median(words.map((w) => w.y1 - w.y0)) || 1;
  const runs: OcrWord[][] = [[words[0]!]];
  for (let i = 1; i < words.length; i++) {
    const prev = words[i - 1]!;
    const cur = words[i]!;
    if (cur.x0 - prev.x1 > lineH * GAP_FACTOR) runs.push([cur]);
    else runs[runs.length - 1]!.push(cur);
  }
  return runs.map(makeRun);
}

function isMeaningfulRun(run: Run, bodyH: number): boolean {
  const avgConf = run.words.reduce((s, w) => s + w.conf, 0) / run.words.length;
  const text = run.words.map((w) => w.text).join(" ");
  const isDevanagari = DEVANAGARI.test(text);
  if (avgConf < (isDevanagari ? MIN_WORD_CONF : MIN_RUN_CONF)) return false;

  if (!/\p{L}/u.test(text)) return false; // page numbers, lone digits
  if (bodyH && run.h < bodyH * 0.55) return false; // footers / tiny print

  // Runs made only of 1–2 character tokens ("I A", "3 I i") are icon/art noise.
  if (run.words.every((w) => w.text.replace(/[^\p{L}\p{M}\p{N}]/gu, "").length <= 2)) return false;

  if (run.words.length === 1) {
    const w = run.words[0]!;
    const letters = (w.text.match(/[\p{L}\p{M}]/gu) ?? []).length;
    if (letters < 3 || w.conf < (isDevanagari ? 60 : 85)) return false; // stray single fragments
  }
  return true;
}

/** The same printed word scanned twice: boxes on one spot, or equal text side by side. */
function isSameWord(a: OcrWord, b: OcrWord): boolean {
  const lineH = Math.max(a.y1 - a.y0, b.y1 - b.y0);
  if (a.text === b.text && Math.abs(a.y0 - b.y0) < lineH * 0.5 && Math.abs(a.x0 - b.x0) < lineH * 3) return true;
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return false;
  const area = (r: OcrWord) => (r.x1 - r.x0) * (r.y1 - r.y0);
  return w * h > 0.5 * Math.min(area(a), area(b));
}

/**
 * OCR sometimes breaks a line in the middle of a paragraph (often around a
 * highlighted word). The loose piece would be read after the whole paragraph,
 * jumping back up the page, so put it back where it sits in the text.
 */
function mergeStrayPieces(regions: Run[][]): void {
  const box = (r: Run[]) => makeRun(r.flatMap((x) => x.words));
  const size = (r: Run[]) => r.reduce((n, run) => n + run.words.length, 0);
  // Longest first, so a whole piece wins over fragments of the same words.
  for (const piece of [...regions].sort((a, b) => size(b) - size(a))) {
    const p = box(piece);
    const host = regions.find((r) => {
      if (r === piece || r.length < 3 || r.length <= piece.length) return false;
      const b = box(r);
      const sizeRatio = Math.max(p.h, b.h) / Math.max(1, Math.min(p.h, b.h));
      return (
        p.y0 > b.y0 - b.h * 0.5 &&
        p.y1 < b.y1 + b.h * 0.5 &&
        p.x0 > b.x0 - b.h * 2 &&
        p.x1 < b.x1 + b.h * 2 &&
        sizeRatio < (p.words.length >= 3 ? 1.45 : 2.2)
      );
    });
    if (!host) continue;
    regions.splice(regions.indexOf(piece), 1);
    const known = host.flatMap((r) => r.words);
    const fresh = piece
      .map((r) => r.words.filter((w) => !known.some((k) => isSameWord(k, w))))
      .filter((ws) => ws.length)
      .map(makeRun);

    // Back to reading order: line by line, left to right.
    const middle = (r: Run) => (r.y0 + r.y1) / 2;
    const rows: Run[][] = [];
    for (const run of [...host, ...fresh].sort((a, b) => middle(a) - middle(b))) {
      const row = rows[rows.length - 1];
      if (row && middle(run) - middle(row[0]!) < Math.max(run.h, row[0]!.h) * 0.7) row.push(run);
      else rows.push([run]);
    }
    host.splice(0, host.length, ...rows.flatMap((row) => row.sort((a, b) => a.x0 - b.x0)));
  }
}

/** Group runs into regions (paragraphs / bubbles) and order them for reading. */
function groupRuns(runs: Run[]): Run[][] {
  const sorted = [...runs].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const regions: Run[][] = [];

  for (const run of sorted) {
    let best: Run[] | null = null;
    for (const region of regions) {
      const last = region[region.length - 1]!;
      const vGap = run.y0 - last.y1;
      const overlap = Math.min(run.x1, last.x1) - Math.max(run.x0, last.x0);
      const minWidth = Math.min(run.x1 - run.x0, last.x1 - last.x0);
      const sizeRatio = Math.max(run.h, last.h) / Math.max(1, Math.min(run.h, last.h));
      // Short runs have noisy heights, so only compare sizes of real lines.
      const sizeLimit = run.words.length >= 3 && last.words.length >= 3 ? 1.45 : 2.2;
      if (
        vGap > -last.h * 0.5 &&
        vGap < Math.max(run.h, last.h) * 1.6 &&
        overlap > minWidth * 0.3 &&
        sizeRatio < sizeLimit // headings start their own region
      ) {
        best = region;
        break;
      }
    }
    if (best) best.push(run);
    else regions.push([run]);
  }

  mergeStrayPieces(regions);

  // Reading order: top to bottom; regions starting at about the same height are
  // read left to right. Grouping into rows first keeps the order consistent
  // (comparing pairs with a tolerance can push a top region to the very end).
  const top = (r: Run[]) => Math.min(...r.map((x) => x.y0));
  const left = (r: Run[]) => Math.min(...r.map((x) => x.x0));
  const bottom = (r: Run[]) => Math.max(...r.map((x) => x.y1));
  const tolerance = median(regions.map((r) => r[0]!.h)) * 1.5;
  const rows: Run[][][] = [];
  for (const region of regions.sort((a, b) => top(a) - top(b))) {
    const row = rows[rows.length - 1];
    if (row && top(region) - top(row[0]!) < tolerance) row.push(region);
    else rows.push([region]);
  }
  return rows.flatMap((row) => {
    // A short bubble beside a long text goes first; after the long text it
    // would mean jumping back up the page.
    const firstEnd = Math.min(...row.map(bottom));
    const isLong = (r: Run[]) => Number(bottom(r) - firstEnd > tolerance * 3);
    return row.sort((a, b) => isLong(a) - isLong(b) || left(a) - left(b));
  });
}

export function filterPageText(lines: OcrLine[], imgW: number, imgH: number): PageReading {
  const allRuns = lines.flatMap(splitLineIntoRuns);
  // Typical body-text height: median of runs that look like real lines of text.
  const bodyH = median(allRuns.filter((r) => r.words.length >= 4).map((r) => r.h));
  const runs = allRuns.filter((r) => isMeaningfulRun(r, bodyH));

  const pct = (v: number, total: number) => Math.round((v / total) * 10000) / 100;
  // A word-meaning box can sit right under the story and end up in its region.
  const withoutGlossary = (region: Run[]) => {
    const start = region.findIndex(
      (r) => r.words.length <= 3 && GLOSSARY.test(r.words.map((w) => w.text).join(" ")),
    );
    return start < 0 ? region : region.slice(0, start);
  };
  const paragraphs = groupRuns(runs).map(withoutGlossary).map((region) =>
    region.flatMap((run) =>
      run.words.map(
        (w): ReadWord => [
          w.text,
          pct(w.x0, imgW),
          pct(w.y0, imgH),
          pct(w.x1 - w.x0, imgW),
          pct(w.y1 - w.y0, imgH),
        ],
      ),
    ),
  );
  return { paragraphs: paragraphs.filter((p) => p.length && !isSideNote(p)) };
}

/** Word-meaning box in Hindi / Sanskrit books. */
const GLOSSARY = /^\P{L}*(शब्दार्थ|शब्द[- ]अर्थ|कठिन शब्द|नए शब्द|नये शब्द)/u;

const LABELS = /^(reading|poem|story|listening|glossary|word ?box|new words)$/i;

/**
 * Glossary / word-meaning boxes ("motto: a short sentence … I tomb: …") and
 * lone section labels ("Reading") are not part of the main text.
 */
function isSideNote(para: ReadWord[]): boolean {
  const text = para.map((w) => w[0]).join(" ");
  if (GLOSSARY.test(text)) return true;
  if (para.length === 1 && LABELS.test(text.replace(/[^\p{L} ]/gu, ""))) return true;
  // Starts with a term (1–5 words) followed by ":" and a lowercase definition.
  if (/^[\p{L}'’() -]{2,40}:\s+\p{Ll}/u.test(text) && /^\p{Lu}?/u.test(text)) {
    const firstColon = text.indexOf(":");
    const term = text.slice(0, firstColon);
    if (term.split(" ").length <= 5 && !/^\p{Ll}/u.test(term)) return true;
  }
  // Several "term: definition" entries in one block.
  return (text.match(/[\p{L})]:\s+\p{Ll}/gu) ?? []).length >= 2;
}

/** Convert a tesseract.js result (recognize(..., { blocks: true })) into OcrLines. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function tesseractToLines(data: any): OcrLine[] {
  const lines: OcrLine[] = [];
  for (const block of data?.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        lines.push({
          words: (line.words ?? []).map(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (w: any): OcrWord => ({
              text: String(w.text ?? ""),
              conf: Number(w.confidence ?? 0),
              x0: w.bbox.x0,
              y0: w.bbox.y0,
              x1: w.bbox.x1,
              y1: w.bbox.y1,
            }),
          ),
        });
      }
    }
  }
  return lines;
}
