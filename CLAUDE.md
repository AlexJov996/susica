# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repository Is

An **Obsidian wiki vault** documenting the Serbian village of Sušica near Gračanica (Kosovo and Metohija), based on the monograph *Sušica kod Gračanice* by Krsta G. Krstić (Belgrade, 1998). The source PDF (`Susica.pdf`, 109 pages, scanned Cyrillic) lives at the repo root. All wiki content is in `wiki/`.

## Vault Structure

```
wiki/
  index.md          — master index of all pages
  overview.md       — domain map
  hot.md            — recently active context cache (read this first each session)
  log.md            — ingest history (newest entries at top)
  families/         — 91 pages, one per family tree (Serbian Cyrillic names)
    _index.md       — index of all family pages grouped by clan
  concepts/         — 10 pages (history, demographics, folklore, education)
  entities/         — 4 pages (Sušica, Gračanica, KiM, Krsta G. Krstić)
  sources/          — 1 page (Susica PDF.md)
  meta/
    dashboard.md    — vault health stats
    lint-report-YYYY-MM-DD.md — latest lint report
_templates/         — entity.md, concept.md frontmatter templates
```

## Frontmatter Schema

Every wiki page requires:
```yaml
---
type: entity | concept | source | meta
title: "Page Title"
created: YYYY-MM-DD
updated: YYYY-MM-DD
tags: [tag1, tag2]
status: seed | developing | complete
sources: ["wiki/sources/Susica PDF.md"]   # entity/concept pages only
---
```

## Reading the PDF

The PDF is a **scanned document** — `pdftotext` returns nothing. Always use vision:

```bash
# Extract pages as PNG (max ~300dpi for readability)
pdftoppm -r 250 -png -f PAGE -l PAGE Susica.pdf /tmp/out/page

# Page numbers: PDF pages 1–109 ≠ book page numbers
# Each PDF page shows two book pages (open spread)
# Family trees start around PDF page 65
# Offset: PDF page 88 ≈ book pages 174–175
```

When a page is too wide to read, crop with ffmpeg:
```bash
ffmpeg -i page.png -vf "crop=W:H:X:Y" cropped.png -y
```

## Two Main Clans

All families belong to one of two residential quarters:
- **Рајковчани** — Крстић clan (13 branches, Stables 1–11) + others
- **Марковчани** — Марковчани clan (Stables 12–18+): Мацић, Максимовић, Столић, Трајковић, Јанковић, Петковић, Петровић

Stablo 16 = "Породица Јовановић и Столић" (PDF pages ~90–92, book pages ~176–180).

## Key Pages to Read First

When starting a new session: read `wiki/hot.md` and `wiki/index.md` before reading individual pages. These give you enough context to avoid redundant full-page reads.

## Plugins Used

- **claude-obsidian** plugin: provides `/wiki-ingest` and `/wiki-lint` agents
- **Obsidian** opens the vault at this directory root

## Language

All wiki content is in **Serbian Cyrillic**. All communication with the user is in Serbian. Preserve all diacritical marks (ћ, ш, ж, č, š, ž, etc.).
