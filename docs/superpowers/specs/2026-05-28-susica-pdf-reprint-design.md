# Susica PDF Re-typeset — Design

**Date:** 2026-05-28
**Status:** Approved for pilot (first 5 pages)

## Goal

Convert `Susica.pdf` (197 MB scanned book, 109 A4 pages, Serbian Cyrillic) into `Susica-reprint.pdf` — a freshly re-typeset PDF with:

- Crisp selectable Cyrillic text in real fonts
- Original photos embedded as raster images cropped from the scan
- Family tree diagrams embedded as cropped images from the scan (per user decision: visual fidelity over searchability for trees)
- Proper book typography (title page, chapter breaks, page numbers, footnotes)

## Non-goals

- Re-extracting genealogies as structured data (the existing `wiki/families/*.md` already does this; this project is about the PDF artifact, not the data).
- Cultural / editorial corrections to the source text. OCR errors will be flagged with `FIXME` markers but the text itself is reproduced faithfully.
- Translation. Output stays in Serbian Cyrillic.

## Pipeline

### Stage 1 — Vision OCR (Read tool on PDF)

- Input: `Susica.pdf`, processed with the `Read` tool's `pages` parameter.
- Chunk size: 5 PDF pages per Read call (well under the 20-page limit, keeps responses focused).
- Output per chunk: `pdf-extract/text/pages-NNN-MMM.md`
- Markdown contents:
  - Heading hierarchy mirroring book structure (`#` book title, `##` chapter, `###` section).
  - Paragraph text with diacritics preserved exactly.
  - Footnotes as standard markdown footnote refs (`[^1]`).
  - Figure markers: `<!-- FIGURE: pdf-page-XX, type=photo|tree|table, caption="..." -->` placed inline where the figure appears in flow.
  - Uncertain text wrapped in `[?...?]`, severe uncertainty wrapped in `FIXME[...]`.
- Each PDF page is one A4 image containing TWO book pages side-by-side. Both must be extracted, in reading order (left-page first, then right-page).

### Stage 2 — Image extraction

- For each `<!-- FIGURE -->` marker, rasterize the source PDF page at 300 DPI:
  `pdftoppm -r 300 -png -f N -l N Susica.pdf /tmp/susica-page-N`
- Pilot approach: embed the full A4 page-spread image when a figure is present. This is simpler than precise bounding-box detection and fine for the pilot. We can refine to cropped figures in a later iteration if quality is unsatisfactory.
- Convert PNG → WebP with `sharp` (already used in the project for AI image gen).
- Output: `pdf-extract/images/page-NNN.webp`.

### Stage 3 — HTML assembly

- Single file: `pdf-extract/book.html`
- Embed Google Fonts: Cormorant Garamond (serif, Cyrillic) + Inter (sans-serif, Cyrillic). Both are already in use in the Next.js app.
- Structure: `<section class="title-page">`, `<section class="toc">`, then one `<section class="chapter">` per chapter.
- Print CSS:
  - `@page { size: A4; margin: 25mm 20mm; }`
  - `page-break-before: always` on chapters.
  - Images: `max-width: 100%; height: auto;` with figure/figcaption.
- Page numbers: handled at render time via Playwright's `footerTemplate` (Chromium does not support CSS `@page` margin boxes for headers/footers).
- All paths to images are relative (so the file can be rendered headlessly).

### Stage 4 — PDF render

- Use Playwright with Chromium headless to print `book.html` to PDF.
- Script: `scripts/render-book-pdf.ts` (new file, TypeScript like the rest of `scripts/`).
- Output: `Susica-reprint.pdf` at project root.

## Pilot deliverable (this session)

1. `pdf-extract/text/pages-001-005.md` — first 5 PDF pages OCR'd (~10 book pages of content).
2. `pdf-extract/images/page-001.webp` … `page-005.webp` — full-page rasters for any page containing a figure.
3. `pdf-extract/book.html` — pilot HTML with whatever chapters exist in pages 1-5.
4. `pdf-extract/Susica-reprint-pilot.pdf` — rendered 5-page sample PDF.
5. User reviews the pilot PDF visually. If approved, we proceed chapter-by-chapter (next session) using the same pipeline.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Vision OCR produces wrong Cyrillic diacritics | Flag with `FIXME`. Human spot-check pilot before scaling. |
| 109 pages × ~10k input tokens/page = very expensive | Pilot first; reassess cost projection from pilot's actual token use. |
| Image cropping degrades photo quality | Pilot uses full-page embeds (no crop) for safety. Refine later. |
| Print CSS quirks (page breaks, font fallbacks) | Render pilot end-to-end before scaling. |
| `wiki/` content diverges from book text | Ignore wiki for re-typeset; OCR fresh from PDF. |

## Out of scope for pilot, in scope for full run

- Per-figure bounding-box cropping (vs full-page embed).
- Table of Contents auto-generation.
- Index of family names.
- Multi-column layout where the original used it.

## File layout

```
pdf-extract/
├── text/
│   ├── pages-001-005.md
│   ├── pages-006-010.md
│   └── …
├── images/
│   ├── page-001.webp
│   ├── page-002.webp
│   └── …
├── book.html
└── Susica-reprint.pdf

scripts/
└── render-book-pdf.ts   (new)

docs/superpowers/specs/
└── 2026-05-28-susica-pdf-reprint-design.md   (this file)
```
