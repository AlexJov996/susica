# Faza 6c — Админ: подаци страна, спомен, бројеви, речник — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admins can edit every frontmatter value a page carries, through forms. Each value goes through the same draft → preview → request → approval flow as text. That covers:
- years, places, documents, people, related pages, aliases, kind and position on the map, role and years of a personality;
- the memorial lists;
- the number tables;
- the glossary;
- the lists of the atar and church intros.

**Architecture:**
- **One schema module,** `lib/admin/schema.ts`, says per file type which keys are editable and how. It describes values as kinds: text, number, year, yes/no, choice, link target, picture, coordinates, list of those, list of small records, and number table.
- **One writer,** `lib/admin/frontmatter.ts`, writes changed values back into the file and touches only the lines of changed keys or changed list items. A list item that did not change keeps its bytes, flow style stays flow, and block stays block.
- **One generic form** (`components/admin/DataForm.tsx`) renders the schema. Number tables get their own grid (`components/admin/TableEditor.tsx`).
- **Validation is unchanged.** The loaders' rules (`lib/content/load.ts` `validate`) and `checkAll` already reject a bad kind, coordinates out of range, a row key that is no column, a broken `ref` or `vidi`, and a route stop that is no place. Approval runs them (6a).

**Tech Stack:** what 6a/6b use; nothing new.

**Spec:** `docs/superpowers/specs/2026-10-30-admin-panel-design.md`:
- §2.1 (everything);
- §6 screen 3 („the type's other fields“);
- §7 row 6c.

## Global Constraints

- Every 6a/6b constraint holds:
  - Serbian Cyrillic UI;
  - unchanged means unchanged;
  - local work on the Neon `dev` branch only (`.env.dev`, host checked);
  - production deploys only on the owner's word.
- **Not editable:** `type`, `slug`, `created`, `order` (order must stay unique per collection; changing it is a later step), and the family files (6d).
- **Not in this phase:** creating a new page, group, table or word entry as a new file. Adding rows, names and words inside an existing file is in scope.
- **Number tables:**
  - a numeric column holds a number or empty (`null`), never a computed value;
  - `total` is the book's printed sum, edited as given;
  - the form says so next to the field („збир како га књига штампа“).
- **Link values** are written in the form the wiki already uses:
  - `places`/`route`: atar slugs;
  - `documents`: dokumenti slugs;
  - `persons`/`person`/`ref`: `кућа/особа` (house/person);
  - `related`/`vidi`: `collection:slug`.

## Review Focus

1. **Untouched data stays byte for byte, for every editable file.** That includes the flow-style lists and the one-line records of spomen names, table rows and glossary words. Covered in Task 2.
2. **An edit that the site would reject** must be stopped at approval with the reason, never committed. Examples: coordinates 150, a row value in a deleted column, a person `ref` that is no tree person. Covered in Task 3.
3. **A table cell typed as „1.234“, „12,5“ or empty** must become 1234, 12.5 or `null` in a numeric column, and stay text in a text column. Covered in Task 5.
4. **Removing an optional value** (an alias, a document, a `ref`) removes it. Removing the last item of an optional list removes the key, not `[]`. A required list (`names`, `rows`, `words`) cannot go empty. Covered in Task 2.
5. **Two admins:** one edits the glossary and another a page that the glossary links with `vidi`. Each request is checked against the deployed site plus its own draft. This is the 6a rule; no new code, the review checks it.

---

### Task 1: The schema of each file

**Files:**
- Create: `lib/admin/schema.ts`
- Test: `tests/admin/schema.test.ts`

**Interfaces:**
- **`Spec`:**
  - `{ key; label; hint?; required? }` combined with one `kind`:
    - `"text"`, `"longtext"`, `"number"`, `"year"` (number or text such as „1315–1321“), `"bool"`;
    - `"select"` with `options: [value, label][]`;
    - `"target"` with `of: "place" | "document" | "person" | "page"`;
    - `"photo"`;
    - `"coords"`;
    - `"list"` with `item: Spec` (scalar kinds only);
    - `"records"` with `fields: Spec[]`;
    - `"table"` (the whole tabela: columns, rows, total, notes, chart, istaknuto).
  - A schema covers only what it lists; title, summary, sources and hero stay in the 6a/6b form.
- `specsFor(path: string, data: Record<string, unknown>): Spec[]`, per type:
  - `tacka`: year, yearLabel, onHome, places, documents, persons, related, aliases.
  - `mesto`: kind (voda/brdo/potez/objekat → Вода/Брдо/Потез/Објекат), coords, approx, autolink, aliases, related.
  - `cin`: years, places, persons, related.
  - `tema`: autolink, related, aliases.
  - `licnost`: role, born, died, person, related, aliases.
  - `dokument`: year, transcript, image, images, related.
  - `spomen`: years, names (records: name, ref person, note).
  - `tabela`: table.
  - `recnik.md`: words (records: word, meaning, vidi page).
  - `_atar.md`: route (list of place), names (records: name, text, source).
  - `_crkva.md`: plan (records: part select оltar/naos/pilastri, cin 1–6), people (records: name, role, ref person, cin), tokens (records: title, photo, cin, text).
  - `o-knjigama.md`: none.
- `readValues(specs, data)`: the values the form starts from.

- [ ] **Step 1: Write the failing tests.**
  - `"every editable file gets the schema of its type"`: loop over `editableFiles()` plus the new collections; each frontmatter key in `data` is either in its schema, in the 6a fields, or in the not-editable list. No key is silently uneditable.
  - `"a letopis point offers its places as atar pages and its related pages as wikilinks"`.

- [ ] **Step 2: Run and see them fail. Implement. Commit** with message `feat(admin): field schema per page type`.

---

### Task 2: Writing values back

**Files:**
- Create: `lib/admin/frontmatter.ts`
- Modify: `lib/admin/file.ts` (`joinFile` takes `values` beside `fields`)
- Test: `tests/admin/frontmatter.test.ts`

**Interfaces:**
- `writeValues(raw: string, specs: Spec[], values: Record<string, unknown>): string`. Only keys whose value changed are written.
  - **Scalars:** the key's own lines are replaced.
  - **Lists of scalars:** written in flow style (`places: [a, b]`) when the original key was flow or absent, block style when it was block.
  - **Records and table rows:**
    - Item by item, an unchanged item keeps its line.
    - A changed or new item is written `  - { k: v, … }`, with quoting only where YAML needs it.
    - A removed item loses its line.
    - Order follows the new list.
  - **An empty optional value** removes the key's lines.
  - **An empty required list** is refused (`Error`, Serbian message).
- `joinFile(raw, { fields, body, values?, specs? }, today?)`.

- [ ] **Step 1: Write the failing tests.**
  - `"every editable file's data written back unchanged gives the same bytes"`: every file of the eight collections, `recnik.md` and both intros.
  - `"changing one place keeps the flow list on one line"`.
  - `"changing one memorial name rewrites only that line; adding one inserts a line after the last"`.
  - `"removing the last alias drops the key; removing a required list's last item is refused"`.
  - `"a table cell change rewrites one row line"`.
  - `"coordinates are written as [x, y] and stay numbers"`.

- [ ] **Step 2: Run and see them fail. Implement. Commit** with message `feat(admin): write frontmatter values back line by line`.

---

### Task 3: Editable files, routes and checks

**Files:**
- Modify:
  - `lib/admin/file.ts` (`EDITABLE`: `wiki/spomen/*.md`, `wiki/brojevi/*.md`, `wiki/recnik.md`);
  - `lib/admin/pages.ts` (sections Спомен, Бројеви, Речник; `hrefForPath`: `/spomen#slug`, `/brojevi#slug`, `/recnik`);
  - `app/admin/actions.ts` (`saveDraftAction` carries `values`);
  - `lib/admin/publish.ts`.
- Test: `tests/admin/fields-flow.test.ts`

**Interfaces:**
- `saveDraftAction(path, { fields, doc, values? }, opts)`: `values` is JSON text, like `doc`. The server re-derives the specs from the file; it never trusts specs or keys from the client. Keys outside the schema are ignored.

- [ ] **Step 1: Write the failing tests.**
  - `"a draft with coordinates out of the map is refused at approval with the reason"`, through `validateDraft`.
  - `"a row value in a column that no longer exists is refused"`.
  - `"a memorial ref that is no tree person is reported"`. That is a warning or an error, per `checkSite`'s current grading; the test pins whichever it is.
  - `"a glossary vidi to a missing page is refused"`.
  - `"keys a client sends outside the schema are ignored"`.
  - `"each new section's files are listed and lead to their anchor on the site"`.

- [ ] **Step 2: Implement. Run the suite. Commit** with message `feat(admin): spomen, brojevi and recnik are editable; values travel with drafts`.

---

### Task 4: The data form

**Files:**
- Create: `components/admin/DataForm.tsx`, `components/admin/TargetInput.tsx`
- Modify:
  - `components/admin/PageForm.tsx` (a „Подаци“ section above the text when specs exist);
  - `app/admin/strane/[...path]/page.tsx`;
  - `app/api/admin/veze/route.ts` (`?of=place|document|person|page` filter, returning the value in the field's form).
- Test: `tests/admin/dataform.test.tsx`

**Interfaces:**
- `<DataForm specs values onChange />` renders each kind:
  - text and number inputs;
  - a year input that keeps text;
  - a checkbox;
  - a select;
  - `TargetInput`: a search box plus the chosen item's title, clearable;
  - a photo field: the 6b `PhotoPicker`;
  - coords: two number inputs 0–100 with „на скици“;
  - lists: chips with ×, plus an add box;
  - records: one card per item with its fields, ↑ ↓ ×, and „Додај“.
- Labels are the spec labels. Hints sit under the fields.

- [ ] **Step 1: Write the failing tests.** happy-dom, React render:
  - `"the form shows each value and gives back the same values when nothing is touched"`;
  - `"adding a memorial name gives the list one more record"`;
  - `"moving a record up swaps it with the one above"`.

- [ ] **Step 2: Implement, then walk it in the browser** (dev database):
  1. a letopis point: change a place, remove an alias, preview;
  2. a place: change the coordinates; preview shows the dot moved on /atar;
  3. a spomen group: add a name with a tree person;
  4. the glossary: change a meaning and a vidi;
  5. at 375 px too.

  Commit with message `feat(admin): data form for page fields, memorial lists and the glossary`.

---

### Task 5: Number tables

**Files:**
- Create: `components/admin/TableEditor.tsx`, `lib/admin/cells.ts`
- Test: `tests/admin/cells.test.ts`, `tests/admin/dataform.test.tsx`

**Interfaces:**
- `parseCell(input: string, num: boolean): string | number | null`.
  - **Numeric columns:** „“ becomes `null`; „1.234“ and „1 234“ become 1234; „12,5“ becomes 12.5. Anything else is refused with a message.
  - **Text columns:** trimmed text, and „“ becomes `null`.
- **TableEditor:**
  - a grid of rows × columns with add/remove/move row;
  - columns: label, „број“ (num), add, remove (a removed column's values leave every row), and move;
  - a total row marked „збир како га књига штампа“, optional;
  - notes (list);
  - chart (kind select, x column, y columns of numeric ones);
  - istaknuto (list of years).

- [ ] **Step 1: Write the failing tests.**
  - `parseCell`: the inputs of Review Focus 3.
  - `"removing a column removes its value from every row and from the chart"`.
  - `"the grid gives back the same table when nothing is touched"`.

- [ ] **Step 2: Implement, then walk it in the browser:**
  1. change a cell;
  2. add a row;
  3. preview /brojevi: the chart and the table show it.

  Commit with message `feat(admin): number tables in a grid`.

---

### Task 6: The owner sees changed data; ship-readiness

**Files:**
- Modify:
  - `lib/admin/diff.ts` (`changedValues(specs, before, after)`);
  - `app/admin/zahtevi/[id]/page.tsx`;
  - `CLAUDE.md`, `docs/CHANGELOG.md`.
- Test: `tests/admin/diff.test.ts`

**Interfaces:**
- `changedValues` gives one row per changed key, with the spec label and before/after as text:
  - lists joined with „, “;
  - records as one line each, „име — напомена“;
  - tables as the changed rows only.
- The request screen shows them under „Подаци“, with the same del/ins marks as the text.

- [ ] **Step 1: Write the failing tests.**
  - `"a changed place and a removed alias are listed with their labels"`.
  - `"a table edit lists only the changed rows"`.

- [ ] **Step 2: Implement.** Run the suite, `tsc`, and `pnpm build` with `SITE_DATA=wiki` (site pages stay ○/●). Update CLAUDE.md (Admin: fields, schema, writer) and CHANGELOG. Commit with message `feat(admin): the owner sees changed data`.

- [ ] **Step 3: Final whole-branch review** (executing-plans).
