import fs from "fs";
import path from "path";

const packageDir = process.cwd();
const srcSettingsPath = path.join(packageDir, "src", "data", "player-settings.json");
const publicSettingsPath = path.join(packageDir, "public", "data", "player-settings.json");
const distDir = path.join(packageDir, "dist");
const distDataDir = path.join(distDir, "data");
const fallback = {
  themeBgColor: "#3ea3e0",
  themeColor: "#3369a9",
  themeColorActive: "#db6c11",
  publisherName1: "BURLINGTON",
  publisherName2: "ENGLISH",
  publisherSlogan: "The Publisher That Cares",
};

let settings = fallback;
if (fs.existsSync(srcSettingsPath)) {
  settings = JSON.parse(fs.readFileSync(srcSettingsPath, "utf8"));
} else if (fs.existsSync(publicSettingsPath)) {
  settings = JSON.parse(fs.readFileSync(publicSettingsPath, "utf8"));
}

fs.mkdirSync(distDataDir, { recursive: true });
fs.writeFileSync(path.join(distDir, ".nojekyll"), "", "utf8");
fs.writeFileSync(path.join(distDataDir, "player-settings.json"), JSON.stringify(settings, null, 2), "utf8");
fs.writeFileSync(
  path.join(distDataDir, "player-settings.js"),
  `window.__PLAYER_SETTINGS__ = ${JSON.stringify(settings, null, 2)};\n`,
  "utf8",
);
