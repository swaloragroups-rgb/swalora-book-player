// npm run book:check [folder] — finds missing files and wrong data before a book is published
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { bookFolder, listFiles, readConfig, readJson, readPages } from "./lib.mjs";

const problems = []; // stop the build
const notes = [];

/** What is wrong with the data.js of an activity. */
function activityProblems(file) {
  const context = { window: {} };
  try {
    vm.runInNewContext(fs.readFileSync(file, "utf8"), context, { timeout: 1000 });
  } catch (error) {
    return [`data.js: ${error.message}`];
  }
  const { title, type, name, description, quick_activity, ...content } = context.window.QUIZ_DATA ?? {};
  if (!Object.keys(content).length) return ["has no questions yet"];
  const folder = path.dirname(file);
  const pictures = [...JSON.stringify(content).matchAll(/"([^"]+\.(?:png|jpe?g|webp|svg|gif|mp3))"/gi)].map((m) => m[1]).filter((f) => !/^https?:/.test(f));
  const lost = [...new Set(pictures)].filter((f) => f.startsWith("/") || !fs.existsSync(path.join(folder, f)));
  return lost.length ? [`${lost.length} pictures or sounds are missing, e.g. ${lost[0]}`] : [];
}
const folders = [process.argv[2] ?? "public"];

for (const folder of folders) {
  const dir = bookFolder(folder);
  const say = (text) => problems.push(`${folder}: ${text}`);
  const has = (file) => fs.existsSync(path.join(dir, file));
  const config = readConfig(dir);
  const { totalPages } = config;

  for (let page = 1; page <= totalPages; page++) {
    const files = [`resources/book/page_${page}.${config.pageExt}`];
    for (const file of files) if (!has(file)) say(`${file} is missing`);
  }

  for (const { title, page, readUntil } of readJson(path.join(dir, "data/toc.json"), { toc: [] }).toc) {
    if (!(page >= 1 && page <= totalPages) || (readUntil && (readUntil < page || readUntil > totalPages))) say(`toc.json "${title}": wrong page`);
  }

  const pages = readPages(dir);
  for (const [page, { items }] of Object.entries(pages)) {
    if (!(page >= 1 && page <= totalPages)) say(`pages.json: there is no page ${page}`);
    const ids = items.map((x) => x.id).filter(Boolean);
    const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (twice.length) say(`page ${page}: id used twice: ${twice.join(", ")}`);
    for (const item of items) {
      if (/^https?:/i.test(item.link)) continue;
      const file = item.link.split("?")[0];
      if (!has(file)) say(`page ${page} "${item.title}": ${file} is missing`);
      const data = file.replace(/index\.html$/, "data.js");
      if (item.type === "iframe" && !item.standalone && /^resources\/Interactivities\/(?!Page\/)/.test(file) ) {
        if (!has(data)) say(`page ${page} "${item.title}": ${data} is missing`);
        else for (const text of activityProblems(path.join(dir, data))) notes.push(`${folder}: page ${page} "${item.title}" (${item.id}): ${text}`);
      }
    }
  }
  const videos = listFiles(path.join(dir, "resources")).filter((f) => /\.mp4$/i.test(f));
  for (const file of videos) {
    const mb = fs.statSync(path.join(dir, "resources", file)).size / 1e6;
    if (mb > 50) notes.push(`${folder}: ${file} is ${Math.round(mb)} MB. Slow on school internet; under 20 MB is better.`);
  }
}

if (notes.length) console.log(`To do before publishing:\n${notes.join("\n")}\n`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`No missing files.`);
