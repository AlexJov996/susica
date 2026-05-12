---
type: meta
title: "Lint Report 2026-05-12"
created: 2026-05-12
updated: 2026-05-12
tags: [meta, lint, health]
status: developing
---

# Wiki Lint Report — 2026-05-12

Vault: `/Users/aleksandarjovanovic/PhpstormProjects/susica`
Scope: Full wiki
DragonScale (Address Validation): NOT ACTIVE
Semantic Tiling: NOT ACTIVE

---

## Summary

- Pages scanned: 111
  - Root (index, overview, hot, log): 4
  - concepts/: 10
  - entities/: 4
  - families/: 91 (90 family pages + _index.md)
  - meta/: 1
  - sources/: 1
- Issues found: 26 (2 critical, 12 warnings, 12 suggestions)

---

## Critical (must fix)

### C-1 — Dead wikilink: [[Manastir Gračanica]]

**Affected page:** `wiki/entities/Gračanica.md`
**Problem:** The link `[[Manastir Gračanica|Манастиру Грачаница]]` points to a page that does not exist anywhere in the vault.
**Suggested fix:** Either create `wiki/entities/Manastir Gračanica.md` as a stub entity page, or change the link to plain text if the monastery is merely mentioned in passing.

---

### C-2 — Dead wikilink: [[Organizovane Zlodela u Sušici]]

**Affected pages:** `wiki/sources/Susica PDF.md` (line 57) and `wiki/entities/Sušica.md` (line 43)
**Problem:** Both pages link to `[[Organizovane Zlodela u Sušici]]`, which has no corresponding file. The concept is partly covered by the existing `wiki/concepts/WWII u Sušici.md`, but the link target does not resolve.
**Suggested fix:** Either create `wiki/concepts/Organizovane Zlodela u Sušici.md` as a dedicated sub-page, or replace both links with `[[WWII u Sušici]]` and note the chapter reference inline.

---

## Warnings (should fix)

### W-1 — Stale family-count in wiki/index.md

**Affected page:** `wiki/index.md` (line 50)
**Problem:** The entry `[[wiki/families/_index|Индекс свих породица]] — 67 страница са детаљним генеалогијама` says 67 pages. The actual count on disk is 90 family pages (plus `_index.md`). The `_index.md` itself correctly states "Укупно: 90 страница." The ingest log (`wiki/log.md`) also recorded "67 страница" — this was the number at the time of the first parallel-agent run but was never updated after the full batch completed.
**Suggested fix:** Update line 50 of `wiki/index.md` to read "90 страница" to match `_index.md` and the actual file count.

---

### W-2 — Stale family-count in wiki/log.md

**Affected page:** `wiki/log.md` (line 16)
**Problem:** The ingest log entry for 2026-05-12 records "67 страница у `wiki/families/`" but 90 family pages exist.
**Suggested fix:** Correct the log entry count to 90.

---

### W-3 — Missing required frontmatter fields in meta/dashboard.md

**Affected page:** `wiki/meta/dashboard.md`
**Problem:** The dashboard page is missing three required frontmatter fields: `created`, `status`, and `tags`. Present fields are only `type` and `updated`.
**Suggested fix:** Add the following to the frontmatter:
```
created: 2026-05-11
status: developing
tags: [meta, dashboard]
```

---

### W-4 — Non-standard status value in families/Томасовић.md

**Affected page:** `wiki/families/Томасовић.md`
**Problem:** This page has `status: stub`. The vault convention uses `seed`, `developing`, or other defined values. `stub` is not used by any other page and will not be caught by dataview queries filtering on standard status values.
**Suggested fix:** Change `status: stub` to `status: seed` to match vault conventions.

---

### W-5 — Orphan pages: meta/dashboard.md, wiki/hot.md, wiki/log.md, wiki/overview.md

**Affected pages:** `wiki/meta/dashboard.md`, `wiki/hot.md`, `wiki/log.md`, `wiki/overview.md`
**Problem:** None of these pages are reachable via a `[[basename]]`-style wikilink from any other page. They are only referenced via path-qualified links (`[[wiki/meta/dashboard]]`, `[[wiki/hot]]`, etc.) originating from `wiki/index.md`. While path-qualified links do resolve correctly, the pages have zero inbound basename-style links, making them invisible to graph-view tools that resolve by filename.
**Suggested fix:** This is acceptable if your wiki tool resolves path-based links (e.g., Obsidian does). Low priority, but consider adding a short cross-reference section to `wiki/overview.md` that links to these meta pages using their basenames.

---

### W-6 — Empty section header: `## Историјат` in entities/Sušica.md

**Affected page:** `wiki/entities/Sušica.md` (line 26)
**Problem:** The `## Историјат` heading contains no direct introductory text. The section jumps immediately to `### Средњи век` without any paragraph summarising the historical arc. This is valid structurally but makes the section heading feel like dead weight.
**Suggested fix:** Add one or two sentences below `## Историјат` summarising the timeline before the sub-headings begin.

---

### W-7 — Inconsistent title in families/Максимовић-Јеврема.md

**Affected page:** `wiki/families/Максимовић-Јеврема.md`
**Problem:** The frontmatter `title:` field reads "Породица Максимовић Јевреима" (with an extra "и" making it "Јевреима" instead of "Јеврема"). This is likely a transcription error during parallel agent creation — the filename, heading, and `_index.md` all say "Јеврема".
**Suggested fix:** Correct the frontmatter `title:` to `"Породица Максимовић Јеврема"`.

---

### W-8 — Seed pages that may need content expansion

**Affected pages:** Four concept/entity pages carry `status: seed`:
- `wiki/concepts/Narodne Proslave i Običaji.md` (updated 2026-05-11)
- `wiki/concepts/Srpska Despotovina.md` (updated 2026-05-11)
- `wiki/concepts/Velika Seoba Srba.md` (updated 2026-05-11)
- `wiki/entities/Gračanica.md` (updated 2026-05-11)

**Problem:** All four were created yesterday (1 day old) and are not yet stale by the 30-day threshold. However, three of these (`Srpska Despotovina`, `Velika Seoba Srba`, `Gračanica`) are referenced from 4–6 other pages, making their thin content a gap in the research wiki.
**Suggested fix:** Prioritise expanding these four pages when ingesting additional source material.

---

### W-9 — wiki/hot.md page count is outdated

**Affected page:** `wiki/hot.md` (line 21)
**Problem:** The header "Странице у Вики (16 укупно)" states 16 total pages. The actual count is now 111 pages (90 family pages were added on 2026-05-12).
**Suggested fix:** Update the count to reflect the current total, or remove the hardcoded count and replace it with a note.

---

### W-10 — Inconsistent page count claim in families/_index.md header

**Affected page:** `wiki/families/_index.md` (line 12)
**Problem:** The page states "Укупно: 90 страница" but there are exactly 90 family `.md` files (excluding `_index.md` itself). This count is correct. However, `wiki/index.md` says 67 (see W-1). The discrepancy between the two index pages should be resolved.
**Suggested fix:** This is already noted under W-1. Once `wiki/index.md` is corrected, this inconsistency disappears.

---

### W-11 — Duplicate source path references (Susica PDF vs wiki/sources/Susica PDF)

**Affected pages:** Multiple pages link to this source in two inconsistent ways:
- `[[Susica PDF]]` — bare name, used in `wiki/hot.md`, `wiki/log.md`, and several concept pages
- `[[wiki/sources/Susica PDF]]` — path-qualified, used in `wiki/index.md`

**Problem:** Both forms resolve to the same file in Obsidian, but the inconsistency makes graph analysis and link auditing harder. The vault has no convention established for which form to prefer.
**Suggested fix:** Standardise on `[[Susica PDF]]` (bare name) throughout, since the file is uniquely named. Update `wiki/index.md` line 17 to use `[[Susica PDF|Сушица код Грачанице (монографија)]]`.

---

### W-12 — families/Јовановић-Митар.md heading references wrong tree number

**Affected page:** `wiki/families/Јовановић-Митар.md` (Notes section)
**Problem:** The notes state "Породично стабло приказано у Хроници као Стабло 4 / Породица Тодоровић" — a reference to "Породица Тодоровић" appears mixed into the Јовановић-Митар notes, suggesting content from a different family page may have been accidentally merged or copied during parallel agent creation.
**Suggested fix:** Review the source PDF pages covering Stablo 4 to confirm whether this cross-reference is intentional or a copy-paste error.

---

## Suggestions (worth considering)

### S-1 — Missing concept page: Сељачка Задруга

**Mentioned in:** `wiki/entities/Sušica.md`, `wiki/concepts/Posleratna Sušica.md`
**Problem:** The agricultural cooperative (Сељачка Задруга) is mentioned in at least two pages as a significant post-WWII institution in Sušica but has no dedicated concept page.
**Suggested fix:** Create `wiki/concepts/Seljačka Zadruga.md` covering its founding, function, and dissolution.

---

### S-2 — Missing concept page: Велика Албанија (WWII-era)

**Mentioned in:** `wiki/entities/Sušica.md`, `wiki/concepts/WWII u Sušici.md`
**Problem:** "Велика Албанија" (the Italian-protectorate Albanian state that controlled Kosovo 1941–1944) is referenced in two pages as the occupying political entity during WWII but has no page.
**Suggested fix:** Create `wiki/concepts/Velika Albanija.md` as a brief contextual entity page.

---

### S-3 — Missing concept page: Балкански ратови

**Mentioned in:** `wiki/overview.md`, `wiki/entities/Sušica.md`
**Problem:** The Balkan Wars (1912–1913) appear in the historical timeline of Sušica but have no dedicated page.
**Suggested fix:** Create `wiki/concepts/Balkanski Ratovi.md` as a thin context page linking back to `[[Sušica]]`.

---

### S-4 — Unlinked entity mentions across concept and entity pages

The following pages contain plain-text mentions of key entities that are already wiki pages but lack wikilinks in those specific passages. These are candidates for adding cross-references:

| Page | Unlinked term | Should link to |
|------|--------------|----------------|
| `concepts/Demografija Sušice.md` | Грачаница, Косов, Сушице | `[[Gračanica]]`, `[[Kosovo i Metohija]]`, `[[Sušica]]` |
| `concepts/Posleratna Sušica.md` | Грачаницу, Косова, Велике | `[[Gračanica]]`, `[[Kosovo i Metohija]]`, `[[Velika Seoba Srba]]` |
| `concepts/WWII u Sušici.md` | Косова, Велика | `[[Kosovo i Metohija]]`, `[[Velika Seoba Srba]]` |
| `entities/Sušica.md` | Грачаница, Крстић, Велика | `[[Gračanica]]`, `[[Krsta G. Krstić]]`, `[[Velika Seoba Srba]]` |
| `entities/Kosovo i Metohija.md` | Грачаница, Сушица, Велико | `[[Gračanica]]`, `[[Sušica]]`, `[[Velika Seoba Srba]]` |
| `entities/Gračanica.md` | Сушица | `[[Sušica]]` |
| `concepts/Srpska Despotovina.md` | Косова, Сушици | `[[Kosovo i Metohija]]`, `[[Sušica]]` |
| `concepts/Velika Seoba Srba.md` | Косова, Сушицу | `[[Kosovo i Metohija]]`, `[[Sušica]]` |
| `concepts/Porodična Stabla.md` | Крстић, Сушици | `[[Krsta G. Krstić]]`, `[[Sušica]]` |
| `concepts/Seoske Slave.md` | Сушици | `[[Sušica]]` |
| `entities/Krsta G. Krstić.md` | Грачанице, Сушица | `[[Gračanica]]`, `[[Sušica]]` |

**Suggested fix:** On a page-by-page editing pass, wrap the first occurrence of each entity name with its wikilink. Subsequent occurrences in the same page may remain as plain text per wiki convention.

---

### S-5 — dashboard.md uses dataview queries with non-existent path wiki/questions

**Affected page:** `wiki/meta/dashboard.md`
**Problem:** The "Open Questions" dataview block queries `FROM "wiki/questions"` — a folder that does not exist in this vault. This query will always return empty results and may produce a warning in Obsidian.
**Suggested fix:** Either remove the "Open Questions" block, change the path to a valid folder, or create a `wiki/questions/` directory if an FAQ/questions workflow is intended.

---

### S-6 — No inbound cross-reference from family pages to WWII u Sušici or Demografija Sušice

**Problem:** The 90 family pages were created by parallel agents and contain very few wikilinks. Family pages that document WWII casualties (e.g., `Филић-Мишић`, `Андрејевић-Бришташтина`, `Крстић-Јордан`, etc.) do not link to `[[WWII u Sušici]]`. Similarly, family pages that note emigration destinations do not link to `[[Demografija Sušice]]`.
**Suggested fix:** On a future editing pass, add a contextual link to `[[WWII u Sušici]]` in family pages that document war casualties, and to `[[Demografija Sušice]]` in those noting emigration.

---

### S-7 — wiki/sources/Susica PDF.md references a chapter link to [[Organizovane Zlodela u Sušici]]

This is the same dead link as C-2 above but warrants a separate note: the source page acts as a table of contents for the PDF, so having a broken chapter link here degrades its usefulness as a navigation hub. Resolving C-2 will fix this automatically.

---

### S-8 — Inconsistent heading capitalisation in concept pages (minor)

Several concept pages mix Serbian Cyrillic section headings with English transliterations in the same file (e.g., `## Пад и Osmanска Освајања` in `Srpska Despotovina.md`). This is a style inconsistency left over from parallel creation.
**Suggested fix:** Standardise section headings to full Cyrillic (e.g., `## Пад и Османска Освајања`). Low priority cosmetic fix.

---

### S-9 — families/_index.md lists "Марковчани (клан)" section missing Максимовић-Ставра sub-tree numbering

**Affected page:** `wiki/families/_index.md` (line 37)
**Problem:** The Марковчани clan section lists `[[Максимовић-Јеврема]] | [[Максимовић-Ставра]]` without the tree-number annotations used for other entries in that section (e.g., "Стабло 16", "Стабло 17", "Стабло 18"). This makes it harder to trace back to the source PDF tree numbers.
**Suggested fix:** Add tree-number annotations for the Максимовић sub-entries once confirmed from the source PDF.

---

### S-10 — wiki/hot.md title typo: "Гавила" should be "Гаврила"

**Affected page:** `wiki/hot.md` (line 15)
**Problem:** "Крста (Гавила) Крстић" — the patronymic is missing the letter "р". The correct form is "Гаврила" as given in `wiki/entities/Krsta G. Krstić.md`.
**Suggested fix:** Correct "Гавила" to "Гаврила".

---

### S-11 — Приштина mentioned in 5 pages without a dedicated entity page

**Mentioned in:** `wiki/hot.md`, `wiki/entities/Kosovo i Metohija.md`, `wiki/entities/Sušica.md`, `wiki/entities/Krsta G. Krstić.md`, `wiki/concepts/Demografija Sušice.md`
**Problem:** Приштина (the regional capital) is mentioned frequently as a migration destination and education centre, but has no entity page. Less urgent than Gračanica (which does have a page) but worth noting.
**Suggested fix:** Create `wiki/entities/Priština.md` as a thin contextual entity page if Приштина becomes more central to the research.

---

### S-12 — Стабло ("tree") numbering is inconsistent across family pages and _index.md

**Problem:** Some family pages in `_index.md` carry explicit tree numbers ("Стабло 16", "Стабло 17") while most do not. The source PDF uses sequential tree numbers throughout section V. Having tree numbers on some pages but not others makes it difficult to navigate back to the PDF.
**Suggested fix:** During the next content expansion pass, add a `tree_number:` frontmatter field or in-body annotation to each family page. The `_index.md` should also be updated to list tree numbers consistently.

---

## Appendix: Checks Performed

| Check | Result |
|-------|--------|
| 1. Orphan pages | 4 warnings (W-5) — meta pages only reachable via path-qualified links |
| 2. Dead wikilinks | 2 critical issues (C-1, C-2) |
| 3. Stale seed pages (>30 days) | 0 — all seed pages are 1 day old |
| 4. Missing concept pages | 3 suggestions (S-1, S-2, S-3) |
| 5. Unlinked entity mentions | 1 suggestion covering 11 pages (S-4) |
| 6. Frontmatter gaps | 1 warning (W-3: dashboard.md missing created/status/tags) |
| 7. Empty heading sections | 1 warning (W-6: Sušica.md ## Историјат lacks intro text) |
| 8. Stale index entries | 2 warnings (W-1, W-2: count says 67, actual is 90) |
| 9. Address validation (DragonScale) | NOT ACTIVE |
| 10. Semantic tiling | NOT ACTIVE |
| Bonus: Non-standard status value | 1 warning (W-4: Томасовић.md uses "stub") |
| Bonus: Title typo | 1 suggestion (S-10: "Гавила" → "Гаврила") |
| Bonus: Frontmatter title typo | 1 warning (W-7: Максимовић-Јеврема title has "Јевреима") |
| Bonus: dataview dead path | 1 suggestion (S-5: wiki/questions/ does not exist) |
