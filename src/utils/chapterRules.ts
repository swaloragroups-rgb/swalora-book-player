// ============================================
// chapterRules — decide WHAT the read-aloud feature may read
// ============================================
//  • Only chapter pages listed in public/data/toc.json. Cover, intro, Contents
//    and activity sections (Art Corner, Project…) are never read.
//  • A chapter is read until its first exercise; the pages after that are
//    skipped. The player finds that page by scanning, so a new book only needs
//    correct titles and page numbers. An optional "readUntil" (last page to
//    read) on a toc.json entry skips the search and shows the button at once.
//  • On a page, reading stops at the first exercise ("A. Read the
//    statements…", "Vocabulary", "अभ्यास", "प्रश्नों के उत्तर लिखिए",
//    "एकपदेन उत्तरत"). English, Hindi and Sanskrit books are supported.
// ============================================

import type { ReadWord } from "@/utils/pageTextFilter";

export interface ChapterEntry {
  title: string;
  page: number;
  readUntil?: number;
  isUnitHeader?: boolean;
}

/** Fewer words than this on a page is a label or a leftover, not a story. */
const MIN_PAGE_WORDS = 5;

/** Contents entries that are activities, not chapters to read aloud. */
const NON_CHAPTER =
  /\b(corner|project|activit(y|ies)|worksheet|assessment|revision|test|answers?|glossary|notes|syllabus)\b|परियोजना|गतिविधि|क्रियाकलाप|मूल्यांकन|मूल्याङ्कन|पुनरावृत्ति|प्रश्न[- ]?पत्र|शब्दकोश|शब्दकोष|परिशिष्ट|विषय[- ]?सूची|अनुक्रम|अभ्यास/i;

/** The chapter that `pageNum` belongs to, or null if it must never be read. */
export function findChapter(pageNum: number, toc: ChapterEntry[]): ChapterEntry | null {
  const entries = toc
    .filter((e) => !e.isUnitHeader && e.title && Number(e.page) >= 1)
    .map((e) => ({ ...e, page: Number(e.page) }));
  // Template data ("demo", "demo", …) says nothing about the real chapters.
  if (entries.length > 1 && new Set(entries.map((e) => e.title)).size === 1) return null;

  const chapter = entries
    .filter((e) => e.page <= pageNum)
    .reduce<ChapterEntry | null>((best, e) => (!best || e.page > best.page ? e : best), null);
  return chapter && !NON_CHAPTER.test(chapter.title) ? chapter : null;
}

export interface PageScan {
  paragraphs: ReadWord[][]; // text before the first exercise
  hitExercise: boolean;
}

/** Does this page hold story text, i.e. no exercise came earlier in its chapter? */
export async function isReadablePage(
  pageNum: number,
  toc: ChapterEntry[],
  scan: (page: number) => Promise<PageScan>,
  isCancelled: () => boolean = () => false,
): Promise<boolean> {
  const chapter = findChapter(pageNum, toc);
  if (!chapter) return false;
  if (chapter.readUntil) return pageNum <= Number(chapter.readUntil);
  for (let page = chapter.page; page < pageNum; page++) {
    if (isCancelled() || (await scan(page)).hitExercise) return false;
  }
  if (isCancelled()) return false;
  const { paragraphs } = await scan(pageNum);
  return paragraphs.reduce((n, p) => n + p.length, 0) >= MIN_PAGE_WORDS;
}

// ---------- Exercise detection ----------

const SECTION_HEADINGS =
  /^(vocabulary|grammar|comprehension|exercises?|activity|activities|listening|speaking|writing|worksheet|assessment|practice|let['’]s|think|project|dictionary|pronunciation|spelling|phonics)$/i;

const INSTRUCTION_VERBS =
  /^(read|write|match|choose|complete|fill|tick|circle|answer|look|listen|work|talk|draw|colour|color|underline|rewrite|identify|use|put|number|say|ask|discuss|make|arrange|join|frame|correct|find|label|sort|unscramble|guess|recite|sing|act|play|cross|encircle|give|tell|describe|form|change|add|replace|punctuate|combine|classify)$/i;

const EXERCISE_WORDS =
  /\b(answers?|questions?|sentences?|statements?|blanks?|columns?|pictures?|correct|given|below|following|true|false|options?|words? in the box)\b/i;

// ---- Hindi / Sanskrit ----

/** Section headings; matched only when they stand on a short line of their own. */
const DEVANAGARI_HEADINGS =
  /^(अभ्यास|प्रश्न[- ]?अभ्यास|प्रश्नाभ्यास|प्रश्नावली|प्रश्नाः|बोध[- ]?प्रश्न|मौखिक|लिखित|व्याकरण|भाषा[- ](ज्ञान|की बात|बोध)|(पाठ|कविता|कहानी) (से|के आस|की बात)|गतिविधि|क्रियाकलाप|रचनात्मक|सोचिए|सोचो और|योग्यता[- ]?विस्तार|परियोजना)/u;

/** "लिखिए", "भरो", "चुनकर"… and Sanskrit "उत्तरत", "पूरयत", "कुरुत"… */
const DEVANAGARI_VERBS = new RegExp(
  "^(" +
    "(लिख|भर|चुन|पढ़|सुन|बोल|जोड़|छाँट|मिला|बता|लगा|बना|सुना|समझा|दोहरा)(िए|िये|ो|ें|इए|इये|ओ|एँ|एं|कर)" +
    "|(दी|की)जि(ए|ये)|करो|करें|मिलान|रेखांकित" +
    "|लिखत|उत्तरत|पूरयत|योजयत|मेलयत|कुरुत|चिनुत|चित्वा|वदत|पठत|रचयत|परिवर्तयत|अनुवदत|निर्दिशत" +
    ")$",
  "u",
);

/** Enough on their own to make an instruction an exercise… */
const STRONG_EXERCISE_WORDS =
  /(^| )(प्रश्नों|प्रश्नान|रिक्त|निम्नलिखित|अधोलिखित|विलोम|पर्यायवाची|एकपदेन|पूर्णवाक्येन|मञ्जूषा|मंजूषा)/u;
/** …and those that also need a number in front ("३. सही उत्तर पर…"). */
const EXERCISE_WORDS_DEVANAGARI = /(^| )(उत्तर|खाली|वाक्य|विकल्प|चित्र|शब्द|निशान|सही|उचित|संस्कृतेन|पदानि|पदं)/u;

const ITEM_MARKER = /^[([]?(\p{Nd}{1,2}|[क-ङ])[.)\]।]*$/u;

function isDevanagariExercise(para: ReadWord[], i: number): boolean {
  const sameLine = (a: ReadWord, b: ReadWord) => Math.abs(a[2] - b[2]) < Math.max(a[4], b[4]) * 0.6;
  if (i > 0 && sameLine(para[i - 1]!, para[i]!)) return false; // only at the start of a line

  const marked = ITEM_MARKER.test(para[i]![0]);
  const rest = para.slice(marked ? i + 1 : i);
  if (!rest.length) return false;

  let lineLength = 1;
  while (lineLength < rest.length && sameLine(rest[lineLength - 1]!, rest[lineLength]!)) lineLength++;
  const line = rest.slice(0, lineLength).map((w) => w[0]).join(" ");
  if (lineLength <= 4 && !/[।॥,!?]/u.test(line) && DEVANAGARI_HEADINGS.test(line)) return true;

  const end = rest.findIndex((w) => endsSentence(w[0]));
  const sentence = rest.slice(0, end < 0 ? rest.length : end + 1).map((w) => w[0]);
  if (!sentence.some((w) => DEVANAGARI_VERBS.test(w.replace(/[^\p{L}\p{M}]/gu, "")))) return false;
  const text = sentence.join(" ");
  return STRONG_EXERCISE_WORDS.test(text) || (marked && EXERCISE_WORDS_DEVANAGARI.test(text));
}

const endsSentence = (t: string) => /[.!?:।॥]["'”’)\]]*$/.test(t);
const clean = (t: string) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.]+$/gu, "");

/**
 * Position where the exercise section starts, or null.
 * Only looks at positions that begin a paragraph or a sentence.
 */
function findExerciseStart(paragraphs: ReadWord[][]): { para: number; word: number } | null {
  for (let p = 0; p < paragraphs.length; p++) {
    const para = paragraphs[p]!;
    for (let i = 0; i < para.length; i++) {
      if (isDevanagariExercise(para, i)) return { para: p, word: i };
      const atStart = i === 0 || endsSentence(para[i - 1]![0]);
      if (!atStart) continue;

      const w0 = clean(para[i]![0]);
      const w1 = clean(para[i + 1]?.[0] ?? "");
      const w2 = clean(para[i + 2]?.[0] ?? "");

      // "A. Read the statements…", "B. Choose…", "1. Match…"
      if (/^([A-H]|\d{1,2})\.?$/.test(w0) && INSTRUCTION_VERBS.test(w1)) return { para: p, word: i };

      // "New Words": a word list with Hindi meanings, not story text
      if (/^new$/i.test(w0) && /^words?$/i.test(w1) && /^[A-Z]/.test(w1)) return { para: p, word: i };

      // "Vocabulary  A. Complete…" — a section heading followed by a capital / marker
      if (SECTION_HEADINGS.test(w0) && (/^[A-Z]/.test(w1) || /^([A-H]|\d)\.?$/.test(w1) || !w1)) {
        return { para: p, word: i };
      }

      // Unlabelled instruction: "Look at the picture below. Write…"
      if (INSTRUCTION_VERBS.test(w0) && /^[A-Z]/.test(para[i]![0])) {
        const sentence: string[] = [];
        for (let k = i; k < para.length; k++) {
          sentence.push(para[k]![0]);
          if (endsSentence(para[k]![0])) break;
        }
        if (EXERCISE_WORDS.test(sentence.join(" ")) && w2 !== "") return { para: p, word: i };
      }
    }
  }
  return null;
}

/** Keep only the text before the exercise section. */
export function cutAtExercise(paragraphs: ReadWord[][]): PageScan {
  const hit = findExerciseStart(paragraphs);
  if (!hit) return { paragraphs, hitExercise: false };
  const kept = paragraphs.slice(0, hit.para);
  const partial = paragraphs[hit.para]!.slice(0, hit.word);
  if (partial.length) kept.push(partial);
  return { paragraphs: kept, hitExercise: true };
}
