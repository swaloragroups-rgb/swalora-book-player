import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile"; // <--- Add this import
import path from "path";
import fs from "fs";

// Helper: Parse CSV Text into row objects
function parseCsv(csvText: string): Record<string, string>[] {
  const lines = csvText.split(/\r?\n/);
  if (lines.length === 0) return [];
  
  const headers = parseCsvRow(lines[0]);
  const rows: Record<string, string>[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = parseCsvRow(line);
    const row: Record<string, string> = {};
    headers.forEach((h, index) => {
      row[h.trim()] = cols[index] ? cols[index].trim() : '';
    });
    rows.push(row);
  }
  return rows;
}

function parseCsvRow(str: string): string[] {
  const arr = [];
  let quote = false;
  let col = "";
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === '"' && (i === 0 || str[i-1] === ',' || quote)) {
      quote = !quote;
      continue;
    }
    if (c === ',' && !quote) {
      arr.push(col);
      col = "";
      continue;
    }
    col += c;
  }
  arr.push(col);
  return arr;
}

// Helper: Extract top level JS blocks from QUIZ_DATA
function extractTopLevelBlocks(jsContent: string): Record<string, string> {
  const match = jsContent.match(/window\.QUIZ_DATA\s*=\s*\{/);
  if (!match || match.index === undefined) {
    return {};
  }

  const start = match.index + match[0].length;
  const blocks: Record<string, string> = {};
  let i = start;
  const length = jsContent.length;

  while (i < length) {
    while (i < length && /[ \t\r\n,]/.test(jsContent[i])) {
      i++;
    }
    if (i >= length) break;

    if (i + 1 < length && jsContent.substring(i, i + 2) === '//') {
      const nextNewline = jsContent.indexOf('\n', i);
      i = nextNewline !== -1 ? nextNewline + 1 : length;
      continue;
    }

    if (i + 1 < length && jsContent.substring(i, i + 2) === '/*') {
      const nextEndComment = jsContent.indexOf('*/', i);
      i = nextEndComment !== -1 ? nextEndComment + 2 : length;
      continue;
    }

    if (jsContent[i] === '}') {
      break;
    }

    const remaining = jsContent.substring(i);
    const keyMatch = remaining.match(/^(['"]?)([\w-]+)\1\s*:/);
    if (!keyMatch) {
      i++;
      continue;
    }

    const key = keyMatch[2];
    i += keyMatch[0].length;

    while (i < length && /[ \t\r\n]/.test(jsContent[i])) {
      i++;
    }
    if (i >= length) break;

    const openChar = jsContent[i];
    if (openChar === '{' || openChar === '[') {
      const stack: string[] = [];
      const valueStart = i;
      let inString = false;
      let strChar: string | null = null;

      while (i < length) {
        const ch = jsContent[i];
        if (inString) {
          if (ch === '\\') {
            i += 2;
            continue;
          }
          if (ch === strChar) {
            inString = false;
          }
        } else {
          if (jsContent.substring(i, i + 2) === '//') {
            const nextNewline = jsContent.indexOf('\n', i);
            i = nextNewline !== -1 ? nextNewline : length;
            continue;
          }
          if (jsContent.substring(i, i + 2) === '/*') {
            const nextEndComment = jsContent.indexOf('*/', i);
            i = nextEndComment !== -1 ? nextEndComment + 2 : length;
            continue;
          }

          if (ch === '"' || ch === "'" || ch === '`') {
            inString = true;
            strChar = ch;
          } else if (ch === '{' || ch === '[' || ch === '(') {
            stack.push(ch);
          } else if (ch === '}' || ch === ']' || ch === ')') {
            const expected = { '}': '{', ']': '[', ')': '(' }[ch];
            if (stack.length > 0 && stack[stack.length - 1] === expected) {
              stack.pop();
            } else if (stack.length > 0) {
              stack.pop();
            }
            if (stack.length === 0) {
              i++;
              break;
            }
          }
        }
        i++;
      }
      blocks[key] = jsContent.substring(valueStart, i).trim();
    } else {
      const valueStart = i;
      let inString = false;
      let strChar: string | null = null;
      while (i < length) {
        const ch = jsContent[i];
        if (inString) {
          if (ch === '\\') {
            i += 2;
            continue;
          }
          if (ch === strChar) {
            inString = false;
          }
        } else {
          if (jsContent.substring(i, i + 2) === '//') {
            const nextNewline = jsContent.indexOf('\n', i);
            i = nextNewline !== -1 ? nextNewline : length;
            continue;
          }
          if (jsContent.substring(i, i + 2) === '/*') {
            const nextEndComment = jsContent.indexOf('*/', i);
            i = nextEndComment !== -1 ? nextEndComment + 2 : length;
            continue;
          }

          if (ch === '"' || ch === "'" || ch === '`') {
            inString = true;
            strChar = ch;
          } else if (ch === ',' || ch === '}') {
            break;
          }
        }
        i++;
      }
      blocks[key] = jsContent.substring(valueStart, i).trim();
    }
  }

  return blocks;
}

// Helper: Recursive copy directory
function copyFolderSync(from: string, to: string) {
  fs.mkdirSync(to, { recursive: true });
  fs.readdirSync(from).forEach(element => {
    const stat = fs.lstatSync(path.join(from, element));
    if (stat.isFile()) {
      fs.copyFileSync(path.join(from, element), path.join(to, element));
    } else if (stat.isDirectory()) {
      copyFolderSync(path.join(from, element), path.join(to, element));
    }
  });
}

function writeJsonAndSyncPublic(srcFilePath: string, data: unknown) {
  const formatted = JSON.stringify(data, null, 2);
  fs.mkdirSync(path.dirname(srcFilePath), { recursive: true });
  fs.writeFileSync(srcFilePath, formatted, 'utf8');

  const publicFilePath = path.join(process.cwd(), 'public', 'data', path.basename(srcFilePath));
  fs.mkdirSync(path.dirname(publicFilePath), { recursive: true });
  fs.writeFileSync(publicFilePath, formatted, 'utf8');
}

function resolveDevDataFile(relPath: string): string | null {
  const safeRel = path.posix.normalize(relPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
  if (!safeRel || safeRel.startsWith('..')) return null;

  const srcCandidate = path.join(process.cwd(), 'src', 'data', safeRel);
  const publicCandidate = path.join(process.cwd(), 'public', 'data', safeRel);
  const srcExists = fs.existsSync(srcCandidate) && fs.statSync(srcCandidate).isFile();
  const publicExists = fs.existsSync(publicCandidate) && fs.statSync(publicCandidate).isFile();

  if (srcExists && publicExists) {
    // Prefer whichever copy was updated most recently (defaulting to src/data when equal)
    return fs.statSync(publicCandidate).mtimeMs > fs.statSync(srcCandidate).mtimeMs
      ? publicCandidate
      : srcCandidate;
  }
  if (srcExists) return srcCandidate;
  if (publicExists) return publicCandidate;
  return null;
}

function generateInteractivitiesPlugin() {
  return {
    name: 'generate-interactivities',
    configureServer(server: any) {
      server.middlewares.use(async (req: any, res: any, next: any) => {
        const reqPath = (req.url || '').split('?')[0];

        if ((req.method === 'GET' || req.method === 'HEAD') && reqPath.startsWith('/data/')) {
          const relPath = reqPath.slice('/data/'.length);
          const filePath = resolveDevDataFile(relPath);
          if (!filePath) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ error: `Data file not found: ${relPath}` }));
            return;
          }

          const ext = path.extname(filePath).toLowerCase();
          const contentType =
            ext === '.json'
              ? 'application/json; charset=utf-8'
              : ext === '.js'
                ? 'application/javascript; charset=utf-8'
                : 'application/octet-stream';
          res.statusCode = 200;
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'no-store');
          res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(filePath));
          return;
        }

        if ((req.method === 'GET' || req.method === 'HEAD') && reqPath === '/css/theme.css') {
          const publicTheme = path.join(process.cwd(), 'public', 'css', 'theme.css');
          const rootTheme = path.join(process.cwd(), 'css', 'theme.css');
          const themePath = fs.existsSync(publicTheme) ? publicTheme : fs.existsSync(rootTheme) ? rootTheme : null;
          if (themePath) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/css; charset=utf-8');
            res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(themePath));
            return;
          }
        }

        if (reqPath === '/api/save-pages' && req.method === 'POST') {
          try {
            let body = '';
            req.on('data', (chunk: any) => {
              body += chunk.toString();
            });
            req.on('end', () => {
              try {
                const payload = JSON.parse(body);
                const pagesJsonPath = path.join(process.cwd(), 'src', 'data', 'pages.json');
                writeJsonAndSyncPublic(pagesJsonPath, payload);
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true }));
              } catch (e: any) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: e.message || 'Invalid JSON payload' }));
              }
            });
          } catch (e: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: e.message || 'Internal server error' }));
          }
        } else if (req.url === '/api/save-toc' && req.method === 'POST') {
          try {
            let body = '';
            req.on('data', (chunk: any) => {
              body += chunk.toString();
            });
            req.on('end', () => {
              try {
                const payload = JSON.parse(body);
                const csvContent = payload.csvContent;
                if (!csvContent) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'csvContent is required' }));
                  return;
                }

                // Helper to parse CSV row
                const parseCsvRow = (str: string) => {
                  const arr = [];
                  let quote = false;
                  let col = "";
                  for (let c of str) {
                    if (c === '"' && col === "" && !quote) { quote = true; continue; }
                    if (c === '"' && quote) { quote = false; continue; }
                    if (c === ',' && !quote) { arr.push(col); col = ""; continue; }
                    col += c;
                  }
                  arr.push(col);
                  return arr;
                };

                const lines = csvContent.split('\n').map((l: string) => l.trim()).filter(Boolean);
                const result = {
                  toc: [] as any[],
                  mediaToc: [] as any[],
                  interactiveToc: [] as any[]
                };

                // Skip header
                for (let i = 1; i < lines.length; i++) {
                  const cols = parseCsvRow(lines[i] || "");
                  if (cols.length < 3) continue;

                  const section = cols[0].trim();
                  const page = parseInt(cols[1] || "0");
                  if (isNaN(page)) continue;

                  const title = cols[2].trim();
                  const link = (cols[3] || "").trim();
                  const isUnitHeader = cols[4]?.toUpperCase() === "TRUE";
                  const mediaType = (cols[5] || "").trim();

                  if (section === "toc") {
                    result.toc.push({ title, page, ...(isUnitHeader && { isUnitHeader }) });
                  } else if (section === "mediaToc") {
                    result.mediaToc.push({ 
                      page, title, 
                      ...(mediaType && { type: mediaType, typ: mediaType }),
                      link,
                      ...(isUnitHeader && { isUnitHeader })
                    });
                  } else if (section === "interactiveToc") {
                    result.interactiveToc.push({
                      page, title, type: mediaType || "iframe", link
                    });
                  }
                }

                // Save to toc.json
                const tocJsonPath = path.join(process.cwd(), 'src', 'data', 'toc.json');
                writeJsonAndSyncPublic(tocJsonPath, result);

                // Read pages.json to update hotspots
                const pagesJsonPath = path.join(process.cwd(), 'src', 'data', 'pages.json');
                let pagesJson: Record<string, any> = {};
                if (fs.existsSync(pagesJsonPath)) {
                  try {
                    pagesJson = JSON.parse(fs.readFileSync(pagesJsonPath, 'utf8'));
                  } catch (e) {
                    pagesJson = {};
                  }
                }

                // Process mediaToc items to throw icons
                for (const item of result.mediaToc) {
                  const pageKey = String(item.page);
                  if (!pagesJson[pageKey]) pagesJson[pageKey] = [];
                  
                  const exists = pagesJson[pageKey].some((h: any) => h.link === item.link);
                  if (!exists) {
                    let maxY = 10;
                    for (const h of pagesJson[pageKey]) {
                      if (h.y >= maxY) {
                        maxY = h.y + 34;
                      }
                    }
                    
                    const type = item.type || 'video';
                    const icon = type === 'audio' ? 'img/icons/audio.svg' : 'img/icons/video.svg';

                    pagesJson[pageKey].push({
                      id: `media-${item.page}-${Math.random().toString(36).substring(2, 7)}`,
                      x: 0,
                      y: maxY,
                      title: item.title,
                      icon: icon,
                      link: item.link,
                      type: type,
                      size: "1024x720"
                    });
                  }
                }

                // Process interactiveToc items to throw icons
                for (const item of result.interactiveToc) {
                  const pageKey = String(item.page);
                  if (!pagesJson[pageKey]) pagesJson[pageKey] = [];
                  
                  const exists = pagesJson[pageKey].some((h: any) => h.link === item.link);
                  if (!exists) {
                    let maxY = 10;
                    for (const h of pagesJson[pageKey]) {
                      if (h.y >= maxY) {
                        maxY = h.y + 34;
                      }
                    }
                    
                    pagesJson[pageKey].push({
                      id: `activity-${item.page}-${Math.random().toString(36).substring(2, 7)}`,
                      x: 0,
                      y: maxY,
                      title: item.title,
                      icon: "img/icons/interactivities.svg",
                      link: item.link,
                      type: "iframe",
                      size: "1024x720"
                    });
                  }
                }

                writeJsonAndSyncPublic(pagesJsonPath, pagesJson);

                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true, pagesData: pagesJson }));
              } catch (e: any) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: e.message || 'Invalid CSV payload' }));
              }
            });
          } catch (e: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: e.message || 'Internal server error' }));
          }
        } else if (req.url === '/api/generate-interactivities' && req.method === 'POST') {
          try {
            let body = '';
            req.on('data', (chunk: any) => {
              body += chunk.toString();
            });
            req.on('end', () => {
              try {
                const payload = JSON.parse(body);
                const csvContent = payload.csvContent;
                if (!csvContent) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'csvContent is required' }));
                  return;
                }

                const rows = parseCsv(csvContent);
                if (rows.length === 0) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'No rows found in CSV' }));
                  return;
                }

                const baseDir = process.cwd();
                const interDir = path.join(baseDir, 'public', 'resources', 'Interactivities');
                const defaultMasterFolder = path.join(baseDir, 'src', 'components', 'Intractivity_templates');
                const pagesJsonPath = path.join(baseDir, 'src', 'data', 'pages.json');

                fs.mkdirSync(interDir, { recursive: true });

                const warnings: string[] = [];

                // Find the first master folder that actually exists, or fall back to default
                let masterFolder = defaultMasterFolder;
                let masterFolderSpecified = false;
                for (const row of rows) {
                  const rowMaster = (row.master_folder || '').trim().replace(/^"|"$/g, '');
                  if (rowMaster) {
                    if (fs.existsSync(rowMaster) && fs.statSync(rowMaster).isDirectory()) {
                      masterFolder = rowMaster;
                      masterFolderSpecified = true;
                      break;
                    }
                  }
                }
                if (!masterFolderSpecified) {
                  warnings.push(`Master folder path in CSV not found. Defaulted templates folder: ${defaultMasterFolder}`);
                }

                // Copy shared Page folder
                const sharedPageDir = path.join(interDir, 'Page');
                fs.mkdirSync(sharedPageDir, { recursive: true });
                const staticFiles = ["app.js", "index.html", "my-app.css"];
                for (const filename of staticFiles) {
                  const src = path.join(masterFolder, filename);
                  const dst = path.join(sharedPageDir, filename);
                  if (fs.existsSync(src)) {
                    fs.copyFileSync(src, dst);
                  }
                }

                const masterBlocksCache: Record<string, Record<string, string>> = {};

                function getMasterBlocks(folderPath: string) {
                  const dataJsPath = path.join(folderPath, 'data.js');
                  if (!fs.existsSync(dataJsPath)) return {};
                  const normPath = path.normalize(dataJsPath);
                  if (masterBlocksCache[normPath]) return masterBlocksCache[normPath];
                  const jsContent = fs.readFileSync(dataJsPath, 'utf8');
                  const blocks = extractTopLevelBlocks(jsContent);
                  masterBlocksCache[normPath] = blocks;
                  return blocks;
                }

                let pagesJson: Record<string, any> = {};
                if (fs.existsSync(pagesJsonPath)) {
                  try {
                    pagesJson = JSON.parse(fs.readFileSync(pagesJsonPath, 'utf8'));
                  } catch (e) {
                    pagesJson = {};
                  }
                }

                for (const row of rows) {
                  const pageNumStr = (row.page_number || '').trim();
                  if (!pageNumStr || isNaN(Number(pageNumStr))) {
                    warnings.push(`Skipped a row: page_number '${pageNumStr}' is invalid`);
                    continue;
                  }
                  
                  const pageNum = parseInt(pageNumStr);
                  const subPagesStr = (row.sub_pages || '').trim();
                  const subPages = isNaN(Number(subPagesStr)) ? 0 : parseInt(subPagesStr);
                  
                  let rowMaster = (row.master_folder || '').trim().replace(/^"|"$/g, '');
                  if (!rowMaster || !fs.existsSync(rowMaster) || !fs.statSync(rowMaster).isDirectory()) {
                    rowMaster = defaultMasterFolder;
                  }

                  const size = (row.size || '1024x720').trim();

                  const foldersToCreate: { folderName: string; keys: string[] }[] = [];

                  const mainKeysStr = (row.data_keys_main || '').trim();
                  const mainKeys = mainKeysStr ? mainKeysStr.split('|').map(k => k.trim()).filter(Boolean) : [];
                  foldersToCreate.push({
                    folderName: `Page_${pageNum}`,
                    keys: mainKeys
                  });

                  for (let s = 1; s <= subPages; s++) {
                    const subKeysStr = (row[`data_keys_sub${s}`] || '').trim();
                    const subKeys = subKeysStr ? subKeysStr.split('|').map(k => k.trim()).filter(Boolean) : [];
                    foldersToCreate.push({
                      folderName: `Page_${pageNum}_${s}`,
                      keys: subKeys
                    });
                  }

                  const pageKey = String(pageNum);
                  if (!pagesJson[pageKey]) pagesJson[pageKey] = [];

                  for (let idx = 0; idx < foldersToCreate.length; idx++) {
                    const cfg = foldersToCreate[idx];
                    const folderPath = path.join(interDir, cfg.folderName);
                    fs.mkdirSync(folderPath, { recursive: true });

                    const masterBlocks = getMasterBlocks(rowMaster);
                    const foundKeys = cfg.keys.filter(k => k in masterBlocks);
                    const missingKeys = cfg.keys.filter(k => !(k in masterBlocks));

                    if (missingKeys.length > 0) {
                      warnings.push(`Page ${pageNum} (${cfg.folderName}): Key(s) not found in master data.js: ${missingKeys.join(', ')}`);
                    }

                    if (foundKeys.length > 0) {
                      const firstKey = foundKeys[0];
                      const typeMap: Record<string, string> = {
                        "mcq": "mcq", "mcq_with_images": "mcq-with-images", "mcq_with_options": "mcq-with-options",
                        "circle_words": "circle-words", "circle_underline_words": "circle-underline-words",
                        "circle_words_multiple": "circle-words-multiple", "mcq_sentence_slash": "mcq-sentence-slash",
                        "highlight_and_erase": "highlight-and-erase", "fib": "fill-in-the-blank",
                        "fib_complete": "complete-fib", "fib_with_table": "table-fib", "fib_simple": "simple-fib",
                        "fib_with_OneBlank": "one-fib", "Fib_Simple_Image": "SimpleFibImage",
                        "fib_alphabet": "fib_alphabet", "fib_word_bank": "fib-word-bank",
                        "fib_sentence_blanks": "fib-sentence-blanks", "fib_with_InLine": "fib_with_InLine",
                        "fib_with_Simple": "fib_with_Simple", "sentence_correction": "sentence-correction",
                        "name_picture": "name_pictures", "fib_correct_incorrect": "fib-correct-incorrect",
                        "dnd": "dnd-with-img", "arrange_order": "arrange-order", "matching_image": "matching-image",
                        "matching_image_3col": "matching-image-3col", "matching_text_number": "matching-text-number",
                        "matching_text_letter": "matching-text-letter", "underline_words": "underline-words",
                        "true_and_false": "true-or-false", "color_box": "color-box", "match_activity": "match_activity",
                        "alphabetical_order": "alphabetical-order", "alphabetical_sentence": "alphabetical-sentence",
                        "picture_description_match": "picture-description-match", "fib_ability_chart": "fib-ability-chart",
                        "essay_plan_fill": "essay-plan-fill", "sentence_tick": "sentence-tick",
                        "group_sorting": "group-sorting", "select_and_tick": "select-and-tick",
                        "fib_with_img": "img-fillin-blanks", "categorize_sentence": "categorize-sentence",
                        "forming_words": "forming-words", "rhyming_words": "rhyming-words",
                        "write_opposites": "write-opposites", "singular_plural": "singular-plural",
                        "listen_and_play": "listen-and-play", "listen_and_number": "listen-number",
                        "chart_table": "chart-table", "word_formation": "word-formation",
                        "compound_nouns_pictures": "compound-nouns-pictures", "sleep_debate_phrasal": "sleep-debate-phrasal-verbs"
                      };
                      const correctType = typeMap[firstKey] || firstKey.replace(/_/g, '-');
                      const lines = [
                        "",
                        "window.QUIZ_DATA = {",
                        '    title: "",',
                        `    type: "${correctType}",`,
                        '    description: "",',
                        ""
                      ];
                      for (const key of foundKeys) {
                        lines.push(`    ${key}: ${masterBlocks[key]},`);
                        lines.push("");
                      }
                      lines.push("}");
                      fs.writeFileSync(path.join(folderPath, 'data.js'), lines.join('\n') + '\n', 'utf8');
                    } else {
                      warnings.push(`Page ${pageNum} (${cfg.folderName}): No valid data keys found. Skipped writing data.js.`);
                    }

                    let imgSource = '';
                    for (const candidate of ['images', 'img']) {
                      const pth = path.join(rowMaster, candidate);
                      if (fs.existsSync(pth) && fs.statSync(pth).isDirectory()) {
                        imgSource = pth;
                        break;
                      }
                    }
                    if (imgSource) {
                      const destImgDir = path.join(folderPath, path.basename(imgSource));
                      if (fs.existsSync(destImgDir)) {
                        fs.rmSync(destImgDir, { recursive: true, force: true });
                      }
                      copyFolderSync(imgSource, destImgDir);
                    }

                    const link = `resources/Interactivities/Page/index.html?page=${cfg.folderName}`;
                    const exists = pagesJson[pageKey].some((ent: any) => ent.link === link);
                    if (!exists) {
                      let maxY = 10;
                      for (const h of pagesJson[pageKey]) {
                        if (h.y >= maxY) {
                          maxY = h.y + 34;
                        }
                      }

                      pagesJson[pageKey].push({
                        id: `activity-${pageNum}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
                        x: 0,
                        y: maxY,
                        title: "Interactivity",
                        icon: "img/icons/interactivities.svg",
                        link: link,
                        type: "iframe",
                        size: size
                      });
                    }
                  }
                }

                // >>> NEW LOGIC: Ensure all iframe hotspots in pagesJson have a folder <<<
                let missingFoldersCreated = 0;
                for (const [page, items] of Object.entries(pagesJson)) {
                  for (const item of (items as any[])) {
                    if (item.type === 'iframe' && item.link) {
                      let folderName = null;
                      const urlMatch = item.link.match(/page=([^&]+)/);
                      if (urlMatch) {
                        folderName = urlMatch[1];
                      } else {
                        const pathMatch = item.link.match(/resources\/Interactivities\/([^\/]+)\//);
                        if (pathMatch && pathMatch[1] !== 'Page') {
                          folderName = pathMatch[1];
                        }
                      }
                      
                      if (folderName) {
                        const folderPath = path.join(interDir, folderName);
                        if (!fs.existsSync(folderPath)) {
                          fs.mkdirSync(folderPath, { recursive: true });
                          let imgSource = '';
                          for (const candidate of ['images', 'img']) {
                            const pth = path.join(defaultMasterFolder, candidate);
                            if (fs.existsSync(pth) && fs.statSync(pth).isDirectory()) {
                              imgSource = pth;
                              break;
                            }
                          }
                          if (imgSource) {
                            const destImgDir = path.join(folderPath, path.basename(imgSource));
                            copyFolderSync(imgSource, destImgDir);
                          }
                          const dataJs = `window.QUIZ_DATA = {\n    title: "",\n    type: "unknown",\n    description: "",\n}`;
                          fs.writeFileSync(path.join(folderPath, 'data.js'), dataJs, 'utf8');
                          missingFoldersCreated++;
                        }
                      }
                    }
                  }
                }
                
                if (missingFoldersCreated > 0) {
                  warnings.push(`Auto-created ${missingFoldersCreated} missing folders based on pages.json.`);
                }

                writeJsonAndSyncPublic(pagesJsonPath, pagesJson);

                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true, pagesData: pagesJson, warnings }));
              } catch (e: any) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: e.message || 'Internal server error' }));
              }
            });
          } catch (e: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: e.message || 'Internal server error' }));
          }
        } else if (req.url === '/api/generate-media' && req.method === 'POST') {
          try {
            let body = '';
            req.on('data', (chunk: any) => {
              body += chunk.toString();
            });
            req.on('end', () => {
              try {
                const payload = JSON.parse(body);
                const csvContent = payload.csvContent;
                if (!csvContent) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'csvContent is required' }));
                  return;
                }

                const rows = parseCsv(csvContent);
                if (rows.length === 0) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'No rows found in CSV' }));
                  return;
                }

                const baseDir = process.cwd();
                const pagesJsonPath = path.join(baseDir, 'src', 'data', 'pages.json');
                const animDir = path.join(baseDir, 'public', 'resources', 'Animations');
                const audioDir = path.join(baseDir, 'public', 'resources', 'audio');

                // Ensure directories exist
                fs.mkdirSync(animDir, { recursive: true });
                fs.mkdirSync(audioDir, { recursive: true });

                const warnings: string[] = [];

                // Read pages.json to update hotspots
                let pagesJson: Record<string, any> = {};
                if (fs.existsSync(pagesJsonPath)) {
                  try {
                    pagesJson = JSON.parse(fs.readFileSync(pagesJsonPath, 'utf8'));
                  } catch (e) {
                    pagesJson = {};
                  }
                }

                for (const row of rows) {
                  const pageNumStr = (row.page_number || '').trim();
                  if (!pageNumStr || isNaN(Number(pageNumStr))) {
                    warnings.push(`Skipped a row: page_number '${pageNumStr}' is invalid`);
                    continue;
                  }

                  const pageNum = parseInt(pageNumStr);
                  const type = (row.type || '').trim().toLowerCase();
                  if (type !== 'video' && type !== 'audio') {
                    warnings.push(`Skipped a row on page ${pageNum}: type '${type}' must be either 'video' or 'audio'`);
                    continue;
                  }

                  const srcPath = (row.file_path || '').trim().replace(/^"|"$/g, '');
                  if (!srcPath) {
                    warnings.push(`Skipped a row on page ${pageNum}: file_path is empty`);
                    continue;
                  }

                  const title = (row.title || '').trim();
                  const tooltip = (row.tooltip || '').trim();
                  const filename = path.basename(srcPath);

                  let destPath = '';
                  let link = '';
                  let icon = '';

                  if (type === 'video') {
                    destPath = path.join(animDir, filename);
                    link = `resources/Animations/${filename}`;
                    icon = 'img/icons/video.svg';
                  } else {
                    destPath = path.join(audioDir, filename);
                    link = `resources/audio/${filename}`;
                    icon = 'img/icons/audio.svg';
                  }

                  // Copy the file if it exists
                  try {
                    let absoluteSrcPath = srcPath;
                    if (!path.isAbsolute(srcPath)) {
                      absoluteSrcPath = path.resolve(baseDir, srcPath);
                    }

                    if (fs.existsSync(absoluteSrcPath)) {
                      fs.copyFileSync(absoluteSrcPath, destPath);
                    } else {
                      warnings.push(`Page ${pageNum}: Source file not found at path '${srcPath}'. Hotspot created, but file not copied.`);
                    }
                  } catch (copyErr: any) {
                    warnings.push(`Page ${pageNum}: Failed to copy file from '${srcPath}' to '${destPath}': ${copyErr.message}`);
                  }

                  const pageKey = String(pageNum);
                  if (!pagesJson[pageKey]) pagesJson[pageKey] = [];

                  // Check if hotspot with the same link already exists
                  const exists = pagesJson[pageKey].some((h: any) => h.link === link);
                  if (!exists) {
                    // Compute non-overlapping y coordinate starting at 10, spacing out by 8%
                    let maxY = 10;
                    for (const h of pagesJson[pageKey]) {
                      const hy = parseFloat(h.y);
                      if (!isNaN(hy) && hy >= maxY) {
                        maxY = hy + 8;
                      }
                    }

                    pagesJson[pageKey].push({
                      id: `media-${pageNum}-${type}-${Math.random().toString(36).substring(2, 7)}`,
                      x: 5,
                      y: Number(maxY.toFixed(2)),
                      title: title || (type.charAt(0).toUpperCase() + type.slice(1)),
                      ...(tooltip && { tooltip }),
                      icon: icon,
                      link: link,
                      type: type,
                      size: "1024x720"
                    });
                  } else {
                    // Update the title and tooltip if they exist
                    const existingHotspot = pagesJson[pageKey].find((h: any) => h.link === link);
                    if (existingHotspot) {
                      if (title) existingHotspot.title = title;
                      if (tooltip) existingHotspot.tooltip = tooltip;
                      else delete existingHotspot.tooltip;
                    }
                  }
                }

                // Save to pages.json
                writeJsonAndSyncPublic(pagesJsonPath, pagesJson);

                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true, pagesData: pagesJson, warnings }));
              } catch (e: any) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: e.message || 'Invalid CSV payload' }));
              }
            });
          } catch (e: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: e.message || 'Internal server error' }));
          }
        } else {
          next();
        }
      });
    }
  };
}

export default defineConfig(({ command }) => ({
  // GitHub Pages serves this project from a repository subpath. Keep local
  // builds relative, but emit the correct subpath for the Pages deployment.
  base: command === "build" ? "/swalora-book-player/" : "./",
  plugins: [
    react(), 
    tailwindcss(), 
    command === 'build' ? viteSingleFile() : null,
    generateInteractivitiesPlugin()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  css: {
    postcss: {
      plugins: [],
    },
  },
  server: {
    port: 3000,
    open: true,
  },
}));
