// npm run book:qr -- <address of the player> [folder]
// QR code (SVG, for print) for every activity, video and audio of a book.
import fs from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { bookFolder, readConfig, readPages } from "./lib.mjs";

const [address, folder] = process.argv.slice(2);
if (!/^https?:\/\//.test(address ?? "")) {
  console.error("Give the address where the player will be, e.g. npm run book:qr -- https://books.example.com/player/");
  process.exit(1);
}
const dir = bookFolder(folder);
const { id } = readConfig(dir);
const out = path.resolve("qr", id);
fs.mkdirSync(out, { recursive: true });
let count = 0;
for (const [page, { items }] of Object.entries(readPages(dir))) {
  for (const item of items.filter((i) => i.id)) {
    const link = `${address.replace(/\/*$/, "/")}#/page/${page}?open=${item.id}`;
    fs.writeFileSync(path.join(out, `page_${page}_${item.id}.svg`), await QRCode.toString(link, { type: "svg", errorCorrectionLevel: "M", margin: 4 }));
    count++;
  }
}
console.log(`${count} QR codes in ${out}`);
