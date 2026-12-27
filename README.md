# Swalora Book Player

A player for one digital school book: page turning, activities, reading aloud, notes and highlights, and
smartboard tools. It runs from any static web server. The list of books is a separate website.

## Commands

Node 24 is needed.

| Command | What it does |
| --- | --- |
| `npm install` | Install once |
| `npm run dev` | Player at http://localhost:3000, page editor at `/#/edit` |
| `npm run build` | Checks the book and writes the finished player to `dist/` |
| `npm run preview` | Shows `dist/` |
| `npm run book:new -- book.pdf B2 "English" "Grade 4" english` | Makes `books/B2/` from a PDF. Copy its `data` and `resources` over those in `public/` to show it |
| `npm run book:check` | Lists missing files and activities without content |
| `npm run book:qr -- https://address/of/player/` | QR codes for print, in `qr/` |

## Files in `public/`

| File | Content |
| --- | --- |
| `data/config.json` | Book ID, language (`english`, `hindi`, `sanskrit`), subject, class, pages, page size, colours, publisher name and slogan |
| `data/toc.json` | Chapters. `readUntil` is the last page to read aloud |
| `data/pages.json` | Icons (`items`) of each page |
| `img/logo-icon.webp`, `img/main-logo.webp` | Logo in the header and on the loading screen |
| `resources/book/` | `page_1.webp`, `page_2.webp`, … |
| `resources/Interactivities/` | Activities. `Page/` is the shared program; other folders hold `data.js`, pictures and sound. An activity with its own program needs `"standalone": true` in `pages.json` |

## One build for many books

`dist/` holds nothing about a book in its program, so it can be copied for the next book without a new build:

1. Copy `dist/` to a new folder.
2. Replace `data/` and `resources/` (keep `resources/Interactivities/Page/`, the shared activity program).
3. Give `data/config.json` its own `id`. Notes, highlights and bookmarks are kept by this ID, so two books with
   the same ID on one website would share them.
4. For another publisher, replace the two logos in `img/`.
5. Put the folder on a web server. It does not open by a double click on `index.html`.

## Links

`#/page/19` opens a page, and `#/page/19?open=quiz-1` an item on that page. A click on the logo goes one
step back in the browser, to the website that opened the player.

## Reading aloud

A click on a page opens it large; the speaker button reads its story text. The text is scanned in the browser
(tesseract.js, loaded from a CDN) and spoken by the voice of the browser, so it needs internet the first time.

## Page turning

`src/components/book/FlipBook.tsx` and `foldGeometry.ts` are our own code. No page-turn library is used.
