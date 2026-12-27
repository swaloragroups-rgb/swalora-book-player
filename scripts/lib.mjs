import fs from "node:fs";
import path from "node:path";

/** Every script works on one book folder: the one that holds data/ and resources/. */
export function bookFolder(arg = "public") {
  const dir = path.resolve(arg);
  if (!fs.existsSync(path.join(dir, "data/config.json"))) {
    console.error(`No data/config.json in ${dir}. Give the folder of a book, e.g. public/books/B2`);
    process.exit(1);
  }
  return dir;
}

export const readJson = (file, fallback) => {
  if (!fs.existsSync(file) && fallback !== undefined) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
};

export function writeJson(file, value, pretty = true) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, pretty ? 2 : undefined) + "\n");
}

export function readConfig(dir) {
  const c = readJson(path.join(dir, "data/config.json"));
  return { ...c, id: c.id ?? c.bookCode, totalPages: c.totalPages ?? c.numberOfPages, pageExt: c.pageExt ?? "webp" };
}

/** All files below a folder, as "a/b.txt". */
export function listFiles(dir, prefix = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(path.join(dir, entry.name), name) : [name];
  });
}

/** pages.json in the new form, whichever form the file has. */
export function readPages(dir) {
  const raw = readJson(path.join(dir, "data/pages.json"), {});
  return Object.fromEntries(
    Object.entries(raw).map(([page, d]) => [page, { items: Array.isArray(d) ? d : (d.items ?? []) }]),
  );
}
