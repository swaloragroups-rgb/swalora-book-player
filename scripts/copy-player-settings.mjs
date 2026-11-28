import fs from "fs";
import path from "path";

const rootDir = path.resolve(process.cwd(), "..", "..");
const sourcePath = path.join(rootDir, "media", "player-settings", "settings.json");
const distDataDir = path.join(process.cwd(), "dist", "data");
const fallback = {
  themeBgColor: "#3ea3e0",
  themeColor: "#3369a9",
  themeColorActive: "#db6c11",
  publisherName1: "BURLINGTON",
  publisherName2: "ENGLISH",
  publisherSlogan: "The Publisher That Cares",
};

let settings = fallback;
if (fs.existsSync(sourcePath)) {
  settings = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
}

fs.mkdirSync(distDataDir, { recursive: true });
fs.writeFileSync(path.join(distDataDir, "player-settings.json"), JSON.stringify(settings, null, 2), "utf8");
fs.writeFileSync(
  path.join(distDataDir, "player-settings.js"),
  `window.__PLAYER_SETTINGS__ = ${JSON.stringify(settings, null, 2)};\n`,
  "utf8",
);
