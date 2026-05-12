---
type: meta
title: "Dashboard"
created: 2026-05-11
updated: 2026-05-12
tags: [meta, dashboard]
status: developing
---

# Wiki Dashboard

## Vault Health (2026-05-12)

| Metric | Value |
|--------|-------|
| Total pages | 111 |
| Family pages | 90 |
| Concept pages | 10 |
| Entity pages | 4 |
| Source pages | 1 |
| Meta / root pages | 6 |
| Critical issues | 2 |
| Warnings | 12 |
| Suggestions | 12 |
| Last lint report | [[lint-report-2026-05-12]] |

## Status Overview

| Status | Count | Pages |
|--------|-------|-------|
| developing | 106 | Most entities, concepts, and all family pages |
| seed | 4 | Gračanica, Srpska Despotovina, Velika Seoba Srba, Narodne Proslave i Običaji |
| stub | 1 | Томасовић (non-standard — should be "seed") |

## Top Issues to Fix

1. **[C-1]** Dead link `[[Manastir Gračanica]]` in `entities/Gračanica.md` — create page or remove link
2. **[C-2]** Dead link `[[Organizovane Zlodela u Sušici]]` in `sources/Susica PDF.md` and `entities/Sušica.md` — create page or redirect to `[[WWII u Sušici]]`
3. **[W-1]** `wiki/index.md` says "67 страница" for family pages — correct to 90
4. **[W-3]** `meta/dashboard.md` missing `created`, `status`, `tags` frontmatter fields
5. **[W-7]** Title typo in `families/Максимовић-Јеврема.md`: "Јевреима" should be "Јеврема"
6. **[W-10]** Typo in `wiki/hot.md`: "Гавила" should be "Гаврила"

## Recent Activity
```dataview
TABLE type, status, updated FROM "wiki" SORT updated DESC LIMIT 15
```

## Seed Pages (Need Development)
```dataview
LIST FROM "wiki" WHERE status = "seed" SORT updated ASC
```

## Entities Missing Sources
```dataview
LIST FROM "wiki/entities" WHERE !sources OR length(sources) = 0
```
