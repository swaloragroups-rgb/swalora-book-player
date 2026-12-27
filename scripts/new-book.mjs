// ============================================
// npm run book:new -- <book.pdf> <ID> "<subject>" "<class>" [english|hindi|sanskrit]
// ============================================
// Makes books/<ID>/ from a PDF: page images, config, and chapters (from the PDF
// bookmarks). To show the book, replace public/data and
// public/resources with the two folders it makes.
// ============================================
import fs from "node:fs";
import path from "node:path";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import { readConfig, writeJson } from "./lib.mjs";

const [pdfFile, id, subject, klass = "", language = "english"] = process.argv.slice(2);
if (!pdfFile || !subject || !/^[\w-]+$/.test(id ?? "")) {
  console.error('Usage: npm run book:new -- <book.pdf> <ID> "<subject>" "<class>" [language]');
  process.exit(1);
}
const dir = path.resolve("books", id);
if (fs.existsSync(dir)) {
  console.error(`Book ${id} is already there.`);
  process.exit(1);
}

Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });
const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
const assets = path.resolve("node_modules/pdfjs-dist").replaceAll("\\", "/");
const pdf = await getDocument({
  data: new Uint8Array(fs.readFileSync(pdfFile)),
  cMapUrl: `${assets}/cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${assets}/standard_fonts/`,
  wasmUrl: `${assets}/wasm/`,
}).promise;

const HEIGHT = 1710;
fs.mkdirSync(path.join(dir, "resources/book"), { recursive: true });
let size;
for (let n = 1; n <= pdf.numPages; n++) {
  const page = await pdf.getPage(n);
  const viewport = page.getViewport({ scale: HEIGHT / page.getViewport({ scale: 1 }).height });
  size ??= { bookWidth: Math.round(viewport.width), bookHeight: HEIGHT };
  const canvas = createCanvas(Math.round(viewport.width), HEIGHT);
  await page.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise;
  fs.writeFileSync(path.join(dir, `resources/book/page_${n}.webp`), await canvas.encode("webp", 85));
  page.cleanup();
  console.log(`page ${n} of ${pdf.numPages}`);
}

const toc = [];
for (const entry of (await pdf.getOutline()) ?? []) {
  const dest = typeof entry.dest === "string" ? await pdf.getDestination(entry.dest) : entry.dest;
  if (dest?.[0]) toc.push({ title: entry.title.trim(), page: (await pdf.getPageIndex(dest[0])) + 1 });
}

// Colours and publisher stay as in the present book.
const { themeBgColor, themeColor, themeColorActive, publisherName1, publisherName2, publisherSlogan } = readConfig("public");
writeJson(path.join(dir, "data/config.json"), { id, language, subject, class: klass, totalPages: pdf.numPages, ...size, pageExt: "webp", themeBgColor, themeColor, themeColorActive, publisherName1, publisherName2, publisherSlogan });
writeJson(path.join(dir, "data/toc.json"), { toc });
writeJson(path.join(dir, "data/pages.json"), {});
console.log(`Book ${id} is ready in ${dir}.${toc.length ? "" : " The PDF has no bookmarks: write the chapters in data/toc.json."}`);
