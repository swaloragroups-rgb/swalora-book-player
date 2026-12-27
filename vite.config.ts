import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { readJson } from "./scripts/lib.mjs";

/** The licences of the libraries and fonts inside the player ask for their text to be passed on. */
function licenses(): Plugin {
  return {
    name: "player-licenses",
    apply: "build",
    generateBundle() {
      const names = Object.keys(readJson("package.json").dependencies);
      const texts = names.map((name) => {
        const dir = path.join("node_modules", name);
        const { version, license } = readJson(path.join(dir, "package.json"));
        const file = fs.readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
        return `${name} ${version} (${license})\n\n${file ? fs.readFileSync(path.join(dir, file), "utf8").trim() : ""}`;
      });
      this.emitFile({ type: "asset", fileName: "licenses.txt", source: texts.join(`\n\n${"=".repeat(70)}\n\n`) });
    },
  };
}

/** Only while developing: lets the page editor (/#/edit) save pages.json. */
function editorSave(): Plugin {
  return {
    name: "player-editor-save",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__save", (req, res) => {
        const reply = (status: number, text: string) => {
          res.statusCode = status;
          res.end(text);
        };
        // JSON only: other websites cannot send that type here without permission.
        if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) return reply(405, "POST JSON");
        let body = "";
        req.setEncoding("utf8");
        req.on("data", (chunk) => (body += chunk));
        req.on("end", () => {
          try {
            fs.writeFileSync("public/data/pages.json", JSON.stringify(JSON.parse(body), null, 2) + "\n");
            reply(200, "Saved");
          } catch (error) {
            reply(500, String(error));
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: "./", // works in any folder of any server
  plugins: [react(), tailwindcss(), licenses(), editorSave()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 3000,
    open: true,
  },
});
