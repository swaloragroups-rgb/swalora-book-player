"""
Page Folder & page.js Generator (CSV Mode v2)
==============================================
Reads a CSV file to:
  1. Create a single shared "Page" folder with app.js, index.html, my-app.css
  2. Create Page_{number} folders (and Page_{number}_{sub} if sub-pages) with data.js + img/
  3. Generate data/page.js with PAGES_LINKING entries (auto-calculated coordinates)

CSV columns:
  page_number, sub_pages, data_keys_main, data_keys_sub1, data_keys_sub2, ..., master_folder, size

  - page_number     : e.g. 52 (required)
  - sub_pages       : number of sub-pages (0 or empty = only Page_52, 1 = Page_52 + Page_52_1, etc.)
  - data_keys_main  : pipe-separated keys for the main Page_{number} folder
  - data_keys_sub1  : pipe-separated keys for Page_{number}_1 (needed if sub_pages >= 1)
  - data_keys_sub2  : pipe-separated keys for Page_{number}_2 (needed if sub_pages >= 2)
  - data_keys_sub3  : pipe-separated keys for Page_{number}_3 (needed if sub_pages >= 3)
  - master_folder   : path to master folder with app.js, index.html, my-app.css, data.js, images/
  - size            : popup size (default "1024x720")

Folder structure created:
  resources/Interactivities/
    Page/                  ← shared folder (app.js, index.html, my-app.css) - created ONCE
    Page_16/               ← data.js + images/
    Page_16_1/             ← data.js + images/ (if sub_pages >= 1)
    Page_20/               ← data.js + images/
    Page_20_1/             ← data.js + images/ (if sub_pages >= 1)
    Page_20_2/             ← data.js + images/ (if sub_pages >= 2)

Coordinate auto-calculation:
  - y starts at 10, increments by 22 for each entry under same page_number
  - x is always "0"
"""

import os
import re
import csv
import shutil
import sys
from pathlib import Path


# ──────────────────────────────────────────────
#  Constants
# ──────────────────────────────────────────────

Y_START = 10       # y coordinate for the first entry
Y_INCREMENT = 34   # y increment for each additional entry
DEFAULT_SIZE = "1024x720"
STATIC_FILES = ["app.js", "index.html", "my-app.css"]
MAX_SUB_PAGES = 5  # max sub-pages supported

ACTIVITY_TYPES_FALLBACK = {
    "MCQ": "mcq",
    "MCQ_WITH_IMAGES": "mcq-with-images",
    "MCQ_WITH_OPTIONS": "mcq-with-options",
    "CIRCLE_WORDS": "circle-words",
    "CIRCLE_UNDERLINE_WORDS": "circle-underline-words",
    "CIRCLE_WORDS_MULTIPLE": "circle-words-multiple",
    "MCQ_SENTENCE_SLASH": "mcq-sentence-slash",
    "HIGHLIGHT_AND_ERASE": "highlight-and-erase",
    "FIB": "fill-in-the-blank",
    "FIB_COMPLETE": "complete-fib",
    "FIB_TABLE": "table-fib",
    "FIB_SIMPLE": "simple-fib",
    "FIB_ONE": "one-fib",
    "FIB_SIMPLE_IMAGE": "SimpleFibImage",
    "FIB_ALPHABET": "fib_alphabet",
    "FIB_WORD_BANK": "fib-word-bank",
    "FIB_SENTENCE_BLANKS": "fib-sentence-blanks",
    "FIB_WITH_INLINE": "fib_with_InLine",
    "FIB_WITH_SIMPLE": "fib_with_Simple",
    "SENTENCE_CORRECTION": "sentence-correction",
    "NAME_PICTURE": "name_pictures",
    "FIB_CORRECT_INCORRECT": "fib-correct-incorrect",
    "DND": "dnd-with-img",
    "ARRANGE_ORDER": "arrange-order",
    "MATCHING_IMAGE": "matching-image",
    "MATCHING_IMAGE_3COL": "matching-image-3col",
    "MATCHING_TEXT_NUMBER": "matching-text-number",
    "MATCHING_TEXT_LETTER": "matching-text-letter",
    "UNDERLINE_WORDS": "underline-words",
    "TRUE_AND_FALSE": "true-or-false",
    "COLOR_BOX": "color-box",
    "MATCH_ACTIVITY": "match_activity",
    "ALPHABETICAL_ORDER": "alphabetical-order",
    "ALPHABETICAL_SENTENCE": "alphabetical-sentence",
    "PICTURE_DESCRIPTION_MATCH": "picture-description-match",
    "FIB_ABILITY_CHART": "fib-ability-chart",
    "ESSAY_PLAN_FILL": "essay-plan-fill",
    "SENTENCE_TICK": "sentence-tick",
    "GROUP_SORTING": "group-sorting",
    "SELECT_AND_TICK": "select-and-tick",
    "IMG_FILL_IN_BLANK": "img-fillin-blanks",
    "CATEGORIZE_SENTENCE": "categorize-sentence",
    "FORMING_WORDS": "forming-words",
    "RHYMING_WORDS": "rhyming-words",
    "WRITE_OPPOSITES": "write-opposites",
    "SINGULAR_PLURAL": "singular-plural",
    "LISTEN_AND_PLAY": "listen-and-play",
    "LISTEN_AND_NUMBER": "listen-number",
    "CHART_TABLE": "chart-table",
    "WORD_FORMATION": "word-formation",
    "COMPOUND_NOUNS_PICTURES": "compound-nouns-pictures",
    "SLEEP_DEBATE_PHRASAL": "sleep-debate-phrasal-verbs",
    "GROUP_ACTIVITY": "group activity",
}


# ──────────────────────────────────────────────
#  Path helpers
# ──────────────────────────────────────────────

def resolve_base_path(path):
    """Accept any of: base path, resources path, or Interactivities path."""
    norm = os.path.normpath(path).lower()
    if norm.endswith(os.path.join("resources", "interactivities")):
        base = os.path.normpath(os.path.join(path, "..", ".."))
        print(f"  -> Detected Interactivities path. Using base: {base}")
        return base
    elif norm.endswith("resources"):
        base = os.path.normpath(os.path.join(path, ".."))
        print(f"  -> Detected resources path. Using base: {base}")
        return base
    return path


def interactivities_dir(base_path):
    return os.path.join(base_path, "resources", "Interactivities")


def _normalize_activity_token(value):
    return re.sub(r"[^a-z0-9]+", "", (value or "").lower())


def load_activity_types():
    candidates = [
        Path(__file__).resolve().parent / "ActivityTypes.ts",
        Path(__file__).resolve().parents[2] / "types" / "ActivityTypes.ts",
    ]
    for candidate in candidates:
        if candidate.is_file():
            content = candidate.read_text(encoding="utf-8")
            pairs = re.findall(r'^\s*([A-Z0-9_]+)\s*:\s*"([^"]+)"', content, re.MULTILINE)
            if pairs:
                return dict(pairs)
    return ACTIVITY_TYPES_FALLBACK


def resolve_activity_type(activity_key):
    activity_types = load_activity_types()
    target = _normalize_activity_token(activity_key)
    for enum_key, enum_value in activity_types.items():
        if target in {
            _normalize_activity_token(enum_key),
            _normalize_activity_token(enum_value),
        }:
            return enum_value
    return activity_key


# ──────────────────────────────────────────────
#  CSV reading
# ──────────────────────────────────────────────

def read_csv(csv_path):
    """
    Parse the CSV and return a list of row dicts.
    Each row = one page number with optional sub-pages.
    """
    required_cols = {"page_number", "master_folder"}
    rows = []

    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [h.strip() for h in reader.fieldnames]
        missing = required_cols - set(reader.fieldnames)
        if missing:
            print(f"Error: CSV is missing required column(s): {missing}")
            sys.exit(1)

        for i, row in enumerate(reader, start=2):
            row = {k.strip(): (v.strip() if v else "") for k, v in row.items()}

            if not row.get("page_number", "").isdigit():
                print(f"  Warning: Row {i} - invalid page_number '{row.get('page_number')}', skipping.")
                continue

            master = row.get("master_folder", "").strip().strip('"')
            if not master or not os.path.isdir(master):
                print(f"  Warning: Row {i} - master_folder not found: '{master}', skipping.")
                continue
            row["master_folder"] = master

            rows.append(row)

    return rows


# ──────────────────────────────────────────────
#  Build page structure from CSV rows
# ──────────────────────────────────────────────

def build_page_structure(rows):
    """
    Each CSV row = one page number.
    Returns pages_dict: {page_num: {
        "folders": [
            {"folder_name": "Page_16", "data_keys": [...], ...},
            {"folder_name": "Page_16_1", "data_keys": [...], ...},
        ],
        "master_folder": "...",
        "size": "1024x720",
    }}
    """
    pages_dict = {}

    for row in rows:
        page_num = int(row["page_number"])
        sub_pages_str = row.get("sub_pages", "").strip()
        sub_pages = int(sub_pages_str) if sub_pages_str.isdigit() else 0
        master_folder = row["master_folder"]
        size = row.get("size", DEFAULT_SIZE) or DEFAULT_SIZE

        # Parse data keys for main page
        main_keys_str = row.get("data_keys_main", "").strip()
        main_keys = [k.strip() for k in main_keys_str.split("|") if k.strip()]

        # Build folder list: main page first, then sub-pages
        folders = []

        # Main page folder: Page_{number}
        folders.append({
            "folder_name": f"Page_{page_num}",
            "data_keys": main_keys,
            "name": row.get("name", "").strip(),
            "title": row.get("title", "").strip(),
            "activity_type": row.get("activity_type", "").strip(),
        })

        # Sub-page folders: Page_{number}_1, Page_{number}_2, etc.
        for s in range(1, sub_pages + 1):
            sub_keys_str = row.get(f"data_keys_sub{s}", "").strip()
            sub_keys = [k.strip() for k in sub_keys_str.split("|") if k.strip()]
            folders.append({
                "folder_name": f"Page_{page_num}_{s}",
                "data_keys": sub_keys,
                "name": row.get(f"name_sub{s}", "").strip() or row.get("name", "").strip(),
                "title": row.get(f"title_sub{s}", "").strip() or row.get("title", "").strip(),
                "activity_type": row.get(f"activity_type_sub{s}", "").strip() or row.get("activity_type", "").strip(),
            })

        pages_dict[page_num] = {
            "folders": folders,
            "master_folder": master_folder,
            "size": size,
        }

    return pages_dict


# ──────────────────────────────────────────────
#  data.js extraction (robust parser)
# ──────────────────────────────────────────────

def extract_top_level_blocks(js_content):
    """
    Parse window.QUIZ_DATA = { key1: {...}, key2: [...], ... }
    and return a dict of { key_name: raw_block_string }.
    """
    match = re.search(r'window\.QUIZ_DATA\s*=\s*\{', js_content)
    if not match:
        return {}

    start = match.end()
    blocks = {}
    i = start
    length = len(js_content)

    while i < length:
        while i < length and js_content[i] in ' \t\r\n,':
            i += 1
        if i >= length:
            break

        if i + 1 < length and js_content[i:i+2] == '//':
            end = js_content.find('\n', i)
            i = end + 1 if end != -1 else length
            continue

        if i + 1 < length and js_content[i:i+2] == '/*':
            end = js_content.find('*/', i)
            i = end + 2 if end != -1 else length
            continue

        if js_content[i] == '}':
            break

        key_match = re.match(r'(["\']?)([\w-]+)\1\s*:', js_content[i:])
        if not key_match:
            i += 1
            continue

        key = key_match.group(2)
        i += key_match.end()

        while i < length and js_content[i] in ' \t\r\n':
            i += 1
        if i >= length:
            break

        open_char = js_content[i]
        if open_char in '{[':
            stack = []
            value_start = i
            in_string = False
            str_char = None

            while i < length:
                ch = js_content[i]
                if in_string:
                    if ch == '\\':
                        i += 2
                        continue
                    if ch == str_char:
                        in_string = False
                else:
                    if js_content[i:i+2] == '//':
                        end = js_content.find('\n', i)
                        i = end if end != -1 else length
                        continue
                    if js_content[i:i+2] == '/*':
                        end = js_content.find('*/', i)
                        i = end + 2 if end != -1 else length
                        continue
                        
                    if ch in ('"', "'", '`'):
                        in_string = True
                        str_char = ch
                    elif ch in ('{', '[', '('):
                        stack.append(ch)
                    elif ch in ('}', ']', ')'):
                        expected = {'}': '{', ']': '[', ')': '('}.get(ch)
                        if stack and stack[-1] == expected:
                            stack.pop()
                        elif stack:
                            stack.pop()
                        if not stack:
                            i += 1
                            break
                i += 1

            blocks[key] = js_content[value_start:i].strip()
        else:
            value_start = i
            in_string = False
            str_char = None
            while i < length:
                ch = js_content[i]
                if in_string:
                    if ch == '\\':
                        i += 2
                        continue
                    if ch == str_char:
                        in_string = False
                else:
                    if js_content[i:i+2] == '//':
                        end = js_content.find('\n', i)
                        i = end if end != -1 else length
                        continue
                    if js_content[i:i+2] == '/*':
                        end = js_content.find('*/', i)
                        i = end + 2 if end != -1 else length
                        continue
                        
                    if ch in ('"', "'", '`'):
                        in_string = True
                        str_char = ch
                    elif ch in (',', '}'):
                        break
                i += 1
            blocks[key] = js_content[value_start:i].strip()

    return blocks


_master_cache = {}


def get_master_blocks(master_data_js_path):
    """Read and parse a master data.js, with caching."""
    norm_path = os.path.normpath(master_data_js_path)
    if norm_path in _master_cache:
        return _master_cache[norm_path]

    with open(master_data_js_path, "r", encoding="utf-8") as f:
        content = f.read()

    blocks = extract_top_level_blocks(content)
    _master_cache[norm_path] = blocks
    return blocks


def write_data_js(target_dir, data_keys, master_data_js_path, metadata=None):
    """
    Read master data.js, extract only the requested keys,
    and write a new data.js into target_dir.
    """
    metadata = metadata or {}
    metadata_title = metadata.get("title", "")
    metadata_type = metadata.get("activity_type", "")
    metadata_name = metadata.get("name", "")

    if not data_keys:
        if not any([metadata_title, metadata_type, metadata_name]):
            print(f"    [data.js] No data_keys specified, skipping.")
            return

        lines = [
            "",
            "window.QUIZ_DATA = {",
            f'    title: {metadata_title!r},',
            f'    type: {metadata_type!r},',
            f'    name: {metadata_name!r},',
            '    description: "",',
            "}",
        ]
        out_path = os.path.join(target_dir, "data.js")
        with open(out_path, "w", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
        print(f"    [data.js] Written metadata-only payload")
        return

    if not os.path.isfile(master_data_js_path):
        print(f"    Warning: master data.js not found: '{master_data_js_path}'. Skipping.")
        return

    all_blocks = get_master_blocks(master_data_js_path)

    if not all_blocks:
        print(f"    Warning: Could not parse any keys from master data.js.")
        return

    found_keys = []
    missing_keys = []
    for key in data_keys:
        if key in all_blocks:
            found_keys.append(key)
        else:
            missing_keys.append(key)

    if missing_keys:
        print(f"    Warning: Keys not found: {missing_keys}")
        print(f"    Available keys: {list(all_blocks.keys())}")

    if not found_keys:
        print(f"    Warning: No valid keys found. Skipping data.js.")
        return

    first_key = found_keys[0]
    activity_type = resolve_activity_type(first_key)
    lines = [
        "",
        "window.QUIZ_DATA = {",
        f'    title: {metadata_title!r},',
        f'    type: {(metadata_type or activity_type)!r},',
        f'    name: {metadata_name!r},',
        f'    description: "",',
        "",
    ]

    for key in found_keys:
        lines.append(f"    {key}: {all_blocks[key]},")
        lines.append("")

    lines.append("}")

    out_path = os.path.join(target_dir, "data.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"    [data.js] Written with keys: {found_keys}")


# ──────────────────────────────────────────────
#  Copy shared static files into single "Page" folder
# ──────────────────────────────────────────────

def create_shared_page_folder(inter_dir, master_folder):
    """
    Create a single 'Page' folder in Interactivities/ with app.js, index.html, my-app.css.
    This is the shared folder — created only once.
    """
    page_folder = os.path.join(inter_dir, "Page")
    os.makedirs(page_folder, exist_ok=True)

    copied = []
    missing = []
    for filename in STATIC_FILES:
        src = os.path.join(master_folder, filename)
        dst = os.path.join(page_folder, filename)
        if os.path.isfile(src):
            shutil.copy2(src, dst)
            copied.append(filename)
        else:
            missing.append(filename)

    if copied:
        print(f"  [Page/] Copied: {', '.join(copied)}")
    if missing:
        print(f"  [Page/] Warning - not found in master: {', '.join(missing)}")

    copy_shared_assets(page_folder, master_folder)

    return page_folder


def copy_static_files(target_dir, master_folder):
    """Copy app shell files into any target folder."""
    os.makedirs(target_dir, exist_ok=True)

    copied = []
    missing = []
    for filename in STATIC_FILES:
        src = os.path.join(master_folder, filename)
        dst = os.path.join(target_dir, filename)
        if os.path.isfile(src):
            shutil.copy2(src, dst)
            copied.append(filename)
        else:
            missing.append(filename)

    if copied:
        print(f"  [{os.path.basename(target_dir)}/] Copied: {', '.join(copied)}")
    if missing:
        print(f"  [{os.path.basename(target_dir)}/] Warning - not found in master: {', '.join(missing)}")


# ──────────────────────────────────────────────
#  Images copy
# ──────────────────────────────────────────────

def _merge_directory_contents(source_dir, target_dir):
    os.makedirs(target_dir, exist_ok=True)
    for item_name in os.listdir(source_dir):
        source_path = os.path.join(source_dir, item_name)
        target_path = os.path.join(target_dir, item_name)
        if os.path.isdir(source_path):
            _merge_directory_contents(source_path, target_path)
        else:
            shutil.copy2(source_path, target_path)


def copy_shared_assets(page_folder, master_folder):
    for folder_name in ["images", "img", "audios", "audio"]:
        source_dir = os.path.join(master_folder, folder_name)
        if not os.path.isdir(source_dir):
            continue
        target_dir = os.path.join(page_folder, folder_name)
        _merge_directory_contents(source_dir, target_dir)
        count = sum(len(files) for _, _, files in os.walk(target_dir))
        print(f"  [Page/{folder_name}] Ready with {count} file(s)")


# ──────────────────────────────────────────────
#  page.js generation (with merge support)
# ──────────────────────────────────────────────

def load_existing_page_js(page_js_path):
    """Parse existing page.js. Returns {page_num_str: raw_block_text}."""
    existing = {}
    if not os.path.isfile(page_js_path):
        return existing

    with open(page_js_path, "r", encoding="utf-8") as f:
        content = f.read()

    pattern = re.compile(r'(\d+)\s*:\s*\[', re.MULTILINE)
    for m in pattern.finditer(content):
        page_num = m.group(1)
        start = m.end() - 1
        depth = 0
        i = start
        in_string = False
        str_char = None
        while i < len(content):
            ch = content[i]
            if in_string:
                if ch == '\\':
                    i += 2
                    continue
                if ch == str_char:
                    in_string = False
            elif ch in ('"', "'", '`'):
                in_string = True
                str_char = ch
            elif ch == '[':
                depth += 1
            elif ch == ']':
                depth -= 1
                if depth == 0:
                    existing[page_num] = content[start:i+1]
                    break
            i += 1

    return existing


def generate_page_js(base_path, pages_dict):
    data_dir = os.path.join(base_path, "data")
    os.makedirs(data_dir, exist_ok=True)
    page_js_path = os.path.join(data_dir, "page.js")

    # Load existing entries to preserve pages not in current CSV
    existing = load_existing_page_js(page_js_path)

    # Build new entries from CSV
    new_entries = {}
    for page_num in sorted(pages_dict):
        page_info = pages_dict[page_num]
        folders = page_info["folders"]
        size = page_info["size"]

        entry_lines = []
        entry_lines.append("[")

        for idx, folder_cfg in enumerate(folders):
            y_val = Y_START + (idx * Y_INCREMENT)
            entry_lines.append("    {")
            entry_lines.append(f'      "x": "0",')
            entry_lines.append(f'      "y": "{y_val}",')
            entry_lines.append('      "title": "Interactivity",')
            entry_lines.append('      "icon": "img/icons/interactivities.svg",')
            entry_lines.append(f'      "link": "resources/Interactivities/{folder_cfg["folder_name"]}/index.html",')
            entry_lines.append('      "type": "iframe",')
            entry_lines.append(f'      "size": "{size}"')
            entry_lines.append("    },")

        entry_lines.append("  ]")
        new_entries[str(page_num)] = "\n".join(entry_lines)

    # Merge: new entries override, existing preserved
    merged = {}
    for k, v in existing.items():
        merged[int(k)] = v
    for k, v in new_entries.items():
        merged[int(k)] = v

    # Write final page.js
    lines = ["const PAGES_LINKING = {"]
    for page_num in sorted(merged):
        block = merged[page_num]
        block_lines = block.split("\n")
        normalized = []
        for bl in block_lines:
            normalized.append("  " + bl.strip())
        block = "\n".join(normalized)
        lines.append(f'  "{page_num}": {block.strip()},')

        lines.append("")
    lines.append("}")

    with open(page_js_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    new_count = len(new_entries)
    preserved = len(merged) - new_count
    msg = f"  [GENERATED] {page_js_path} ({new_count} new/updated"
    if preserved > 0:
        msg += f", {preserved} preserved from existing"
    msg += ")"
    print(f"\n{msg}")


# ──────────────────────────────────────────────
#  Main
# ──────────────────────────────────────────────

def main():
    print("=" * 60)
    print("  Page Folder & page.js Generator  [CSV Mode v2]")
    print("=" * 60)

    # 1. Get CSV path
    csv_path = input("\nEnter CSV file path: ").strip().strip('"')
    if not os.path.isfile(csv_path):
        print(f"Error: CSV file not found: '{csv_path}'")
        sys.exit(1)

    # 2. Get base project path
    raw_base = input("Enter base project path: ").strip().strip('"')
    if not os.path.isdir(raw_base):
        print(f"Error: '{raw_base}' is not a valid directory.")
        sys.exit(1)
    base_path = resolve_base_path(raw_base)

    # 3. Parse CSV
    print("\nReading CSV...")
    rows = read_csv(csv_path)
    if not rows:
        print("Error: No valid rows found in CSV.")
        sys.exit(1)

    pages_dict = build_page_structure(rows)

    # 4. Show summary
    inter_dir = interactivities_dir(base_path)
    total_folders = sum(len(p["folders"]) for p in pages_dict.values())

    print(f"\n{'=' * 60}")
    print(f"  Summary: {total_folders} page folder(s) + 1 shared Page/ folder")
    print(f"{'=' * 60}")

    # Collect all unique master folders for the shared Page folder
    master_folders_used = set()

    for page_num in sorted(pages_dict):
        page_info = pages_dict[page_num]
        folders = page_info["folders"]
        master_folders_used.add(page_info["master_folder"])
        count = len(folders)
        label = f"{count} folder{'s' if count > 1 else ''}"

        print(f"\n  Page {page_num}  ({label}):")
        for idx, f in enumerate(folders):
            y_val = Y_START + (idx * Y_INCREMENT)
            keys_str = ", ".join(f["data_keys"]) if f["data_keys"] else "no data keys"
            print(f"    {f['folder_name']:<20} y={y_val:<4} keys: [{keys_str}]")

    confirm = input("\nProceed? (y/n) [y]: ").strip().lower()
    if confirm == "n":
        print("Aborted.")
        sys.exit(0)

    # 5. Create shared "Page" folder (app.js, index.html, my-app.css)
    os.makedirs(inter_dir, exist_ok=True)
    print("\nCreating shared Page/ folder...")
    # Use the first master folder found for static files
    first_master = next(iter(master_folders_used))
    shared_page_folder = create_shared_page_folder(inter_dir, first_master)

    # 6. Create Page_{number} folders with data.js + images
    print("\nProcessing page folders...")
    for page_num in sorted(pages_dict):
        page_info = pages_dict[page_num]
        master_folder = page_info["master_folder"]
        master_data_js = os.path.join(master_folder, "data.js")
        copy_shared_assets(shared_page_folder, master_folder)

        for folder_cfg in page_info["folders"]:
            folder_name = folder_cfg["folder_name"]
            folder_path = os.path.join(inter_dir, folder_name)

            if os.path.exists(folder_path):
                print(f"\n  [{folder_name}]  (exists)")
            else:
                os.makedirs(folder_path)
                print(f"\n  [{folder_name}]  (created)")

            # Write data.js
            write_data_js(folder_path, folder_cfg["data_keys"], master_data_js)

    # 7. Generate page.js
    print("\nGenerating page.js...")
    generate_page_js(base_path, pages_dict)

    print(f"\n{'=' * 60}")
    print("  Done!")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
