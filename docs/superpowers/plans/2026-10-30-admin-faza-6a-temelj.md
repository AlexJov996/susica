# Faza 6a — Админ: темељ — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admins sign in by e-mail link and edit the text of every narrative page as a draft. They preview the draft on the real page and send it for approval. The owner sees before and after, approves or returns it with a comment, and an approved page is committed to `wiki/` on GitHub, which deploys it.

**Architecture:**
- **One seam for all wiki reads.** `lib/content/wikiFs.ts` is used by every loader. In draft mode it serves draft texts in place of the files on disk, so the preview and the approval check see exactly what the build will.
- **Postgres holds the working state:** accounts, login tokens and drafts (additive Prisma models).
- **Business rules are pure functions,** tested without a database:
  - the draft state machine;
  - file split/join;
  - Markdown ⇄ editor document;
  - diff;
  - the git blob SHA.
- **Publishing** writes the file to `main` through the GitHub Contents API, guarded by the blob SHA the draft started from.

**Tech Stack:**
- existing: Next.js 15 App Router (server actions, `draftMode`), Prisma/Neon, Vitest;
- new: Tiptap 2 (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-table*`), `yaml` (format-preserving frontmatter edits), `diff` (word diff), Resend (through the Vercel Marketplace integration).

**Spec:** `docs/superpowers/specs/2026-10-30-admin-panel-design.md`. This plan covers phase 6a (§7):
- §2 goals 2–8 for text pages;
- §5.1–5.6;
- §6 screens 1, 2, 3, 6, 7, 8.

Pictures (§5.7), structured fields (6c) and trees (§5.8) are later plans.

## Global Constraints

- All admin UI text is Serbian Cyrillic. Body type at least 18px. Follow the second mockup: `.superpowers/brainstorm/*/content/izmena-strane-v2.html`, with the site's Playfair Display + Onest and gold `#a67e34` on paper `#f7f3ec`.
- **Editable files in 6a:**
  - `wiki/{letopis,atar,crkva,zivot,ljudi,dokumenti}/*.md` (not `_*.md`);
  - `wiki/atar/_atar.md`, `wiki/crkva/_crkva.md`, `wiki/o-knjigama.md`.
- **Editable fields in 6a:** `title`, `summary` and `sources` when present, and the body. All other frontmatter is kept byte for byte. On publish, `updated:` is set to the approval date (`YYYY-MM-DD`) when the key exists.
- **Unchanged means unchanged.** Opening a file and saving it unedited yields the identical bytes.
- **The shared database.** Never `db push`, seed or test against production. Local work uses the Neon dev branch in `.env` (spec §8.4). The new models reach production through `vercel-build`'s `prisma db push` only.
- **Production deploys only on the owner's word.** Approval commits to `main` (that is the feature), but this branch is merged and pushed only when the owner says so.
- **Secrets are never printed or committed:** `GITHUB_TOKEN`, `RESEND_API_KEY`, `ADMIN_SESSION_SECRET`.
- **Env names:**
  - `GITHUB_TOKEN`;
  - `GITHUB_REPO=AlexJov996/susica`;
  - `ADMIN_SESSION_SECRET`;
  - `ADMIN_OWNER_EMAIL`;
  - `ADMIN_MAIL_FROM=Сушица <admin@susica.rs>`;
  - `RESEND_API_KEY` (set by the integration);
  - `SITE_URL` from `lib/content/meta.ts` for links in mails.
- Log the feature in `docs/CHANGELOG.md` and every bug in `docs/BUGS.md` (CLAUDE.md).

## Review Focus

1. **Round trip over the real wiki.** A body with `<cite>`, `[[…|…]]`, `[[!…]]`, `![[…]]`, a GFM table or a two-line paragraph must come back identical. Task 3 tests every file in the editable set.
2. **`main` moved since the draft started.** The owner or another approval changed the file. Approval must refuse with „Страна је у међувремену промењена“, never overwrite. Task 7 tests this with a stubbed GitHub.
3. **A draft that breaks the site:** a dead wikilink, or a removed `title`. Approval must be blocked with the reason, and nothing committed. Task 7 tests this.
4. **Authorization.**
   - Only the owner may approve, return, or manage admins.
   - An admin may only edit, submit or discard their own draft.
   - A forged or expired cookie is no session.
   
   Tests in Tasks 2 and 4 call the guarded functions as the wrong user.
5. **Preview on Vercel.** The serverless function must find `wiki/**` at runtime, and an admin's draft must never be shown to a visitor without the draft-mode cookie. Task 9 verifies this on a preview deployment, and Task 1 tests that an empty overlay changes nothing.

---

### Task 1: One seam for wiki reads, with a draft overlay

**Files:**
- Create: `lib/content/wikiFs.ts`
- Modify: `lib/content/load.ts`, `lib/content/photos.ts`, `scripts/check-links.ts`
- Create: `lib/links/checkAll.ts` (the body of `check-links.ts` as a function)
- Test: `tests/admin/wikiFs.test.ts`

**Interfaces:**
- Produces:
  - `type Overlay = Map<string, string | null>`: path relative to the repo root (`wiki/zivot/skola.md`) → new text, or `null` for deleted.
  - `setOverlayProvider(p: () => Promise<Overlay>): void`.
  - `readWikiFile(abs: string): Promise<string>`.
  - `listWikiDir(abs: string): Promise<string[]>`, which includes overlay files new to that directory.
  - `checkAll(site: Site, root?: string): Promise<{ errors: string[]; warnings: string[] }>`: everything `check-links.ts` checks today, without the exit.
- `getSite` stays `cache()`d per request. The overlay is read inside it.

- [ ] **Step 1: Write the failing tests.**

  The tests use a temp wiki root (see `tests/content/arhiva.test.ts` `wiki()`):
  - `"with no overlay the loaders read the disk"`: `loadCollection("zivot", root)` equals the on-disk result.
  - `"an overlaid file replaces the disk text"`: a provider returning `wiki/zivot/a.md` → a new title makes `loadCollection` return that title.
  - `"a new file in the overlay joins its collection"`.
  - `"checkAll reports a dead wikilink in an overlaid page"`: overlay a body with `[[letopis:nema]]` and expect an error containing `nema`.

- [ ] **Step 2: Run and see them fail.** Run `pnpm vitest run tests/admin/wikiFs.test.ts`. Expected: FAIL, because `wikiFs` does not exist.

- [ ] **Step 3: Implement.**
  - Route every `readFile`/`readdir` of `load.ts` and `photos.ts` through `wikiFs`.
  - Map overlay keys against `process.cwd()` for absolute paths. Tests pass `root`, and the overlay key is relative to `root/..`. Pick one rule and state it in a comment.
  - Move the body of `scripts/check-links.ts` into `checkAll`; the script calls it and exits.

- [ ] **Step 4: Run the tests, the whole suite and `pnpm check:links`.** Expected: all pass, and check-links reports the same counts as before (0 errors, 40 warnings).

- [ ] **Step 5: Commit** with message `feat(admin): wiki reads go through one seam that can overlay drafts`.

---

### Task 2: Accounts, drafts and their rules

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `lib/admin/rules.ts` (pure), `lib/admin/store.ts` (Prisma)
- Test: `tests/admin/rules.test.ts`

**Interfaces:**
- **Prisma models** (additive):
  - `AdminUser { id, email @unique, name, role ("OWNER"|"EDITOR"), active Boolean @default(true), createdAt }`
  - `LoginToken { id, userId, tokenHash @unique, expiresAt, usedAt? }`
  - `Draft { id, path, baseSha, content @db.Text, authorId, status ("DRAFT"|"WAITING"|"RETURNED"|"PUBLISHED"|"DISCARDED"), comment? @db.Text, reviewerId?, commitSha?, createdAt, updatedAt, submittedAt?, decidedAt? }` with `@@index([path, status])`
- **Rules** (`lib/admin/rules.ts`):
  - `type Actor = { id: string; role: "OWNER" | "EDITOR" }`.
  - `type Action = "save" | "submit" | "discard" | "approve" | "return"`.
  - `can(actor, action, draft): true | string`. The string is the Serbian refusal.
  - `next(status, action): Status`.
  - `OPEN = ["DRAFT", "WAITING", "RETURNED"]`.
  - `lockedFor(actor, openDraft?): string | null`: who holds the page, as text for the list.
- **Store** (`lib/admin/store.ts`), thin Prisma calls:
  - `openDraftFor(path)`;
  - `saveDraft(actor, path, baseSha, content)`: creates or updates. It refuses when another author's open draft exists, inside a transaction.
  - `setStatus(id, actor, action, comment?)`, which enforces `can`;
  - `listDrafts(filter)`;
  - `users`, `addUser`, `deactivateUser`.

- [ ] **Step 1: Write the failing tests.**
  - `"an editor can save, submit and discard only their own draft"`.
  - `"only the owner approves or returns, and only a waiting draft"`.
  - `"a returned draft can be edited and submitted again"`.
  - `"a page with another author's open draft is locked for everyone else"`: `lockedFor` returns `"Ђорђе Јевтић ради на нацрту"`, and `"чека одобрење"` for a WAITING one.
  - `"a published or discarded draft frees the page"`.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement the rules and the store. Add the models.**
  - Run `pnpm exec prisma validate` and `prisma generate`.
  - Run `prisma db push` **only** against the dev branch: `DATABASE_URL` must not equal the production URL; check by host before running.

- [ ] **Step 4: Run the suite and `tsc`.** Expected: green.

- [ ] **Step 5: Commit** with message `feat(admin): accounts and drafts with their rules`.

---

### Task 3: A file as fields plus a body, and the body as an editor document

**Files:**
- Create: `lib/admin/file.ts`, `lib/admin/doc.ts`
- Test: `tests/admin/file.test.ts`, `tests/admin/roundtrip.test.ts`

**Interfaces:**
- `splitFile(raw: string): { fields: { title?: string; summary?: string; sources?: string[] }; body: string; kept: string }`.
- `joinFile(raw: string, edit: { fields; body }, today?: string): string`. It edits with `yaml`'s `parseDocument` so untouched keys keep their bytes, and sets `updated` when the key exists and `today` is given.
- `EDITABLE: (path: string) => boolean` (Global Constraints list).
- `type DocNode = { type: string; attrs?: Record<string, unknown>; content?: DocNode[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] }` (ProseMirror JSON).
- `toDoc(md: string): DocNode` and `toMarkdown(doc: DocNode): string`.
- **Nodes:** paragraph, heading (2–3), blockquote with a `cite` attr, bulletList/orderedList, table, `photo` (attrs `file`), and hardBreak.
- **Marks:** bold, italic, `wikilink` (attrs `target` such as `zivot:skola`, `kuca/slug` or `!` for `[[!plain]]`), and link (`href`).

- [ ] **Step 1: Write the failing tests.**
  - `file.test.ts`:
    - `"split then join without edits returns the same bytes"`, for three real files: one with block-list `sources`, one with flow `sources`, and `wiki/o-knjigama.md`.
    - `"changing the title rewrites only the title line"`: the diff of the bytes is one line.
    - `"a summary with a colon or quotes stays valid YAML"`.
    - `"updated is set on publish only where the file has it"`.
  - `roundtrip.test.ts`:
    - `"every editable wiki body survives toDoc → toMarkdown unchanged"`: loop over the real `wiki/` editable set; report each failing file's first differing line.
    - `"a quote keeps its source"`: `> Текст. <cite>Јевтић, 2020</cite>` becomes a blockquote node with `cite: "Јевтић, 2020"`.
    - `"a link to a house keeps its label"`: `[[kuca/krstic|Крстићи]]`.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement.**
  - A small line-based block parser plus an inline tokenizer for the wiki dialect (headings, `>` quotes, lists, GFM tables, paragraphs). Don't use `marked`: its token stream does not give back exact source.
  - **Normalization rule if a file cannot round-trip:** record a `Ruling:` and normalize that file once, in a separate commit (`chore(wiki): normalize <file> for the editor`). Check that `check:links` and its page render are unchanged. Never relax the test.

- [ ] **Step 4: Run them.** Expected: PASS for all editable files.

- [ ] **Step 5: Commit** with message `feat(admin): wiki files as fields and an editor document, round-trip exact`.

---

### Task 4: Sign-in by e-mail link, sessions, mail

**Files:**
- Create:
  - `lib/admin/session.ts`, `lib/admin/mail.ts`;
  - `app/admin/prijava/page.tsx`;
  - `app/api/admin/prijava/route.ts` (POST e-mail → mail a link);
  - `app/api/admin/veza/route.ts` (GET `?t=` → session cookie, redirect `/admin`);
  - `app/api/admin/odjava/route.ts`.
- Modify: `middleware.ts`
- Test: `tests/admin/session.test.ts`

**Precondition (owner):** spec §8.1 and §8.3, Resend installed and the env set. The executor runs `vercel integration add resend/resend-email --yes --no-claim`. If it needs the browser, stop and ask the owner. Then use the provider skill it installs for the send call.

**Interfaces:**
- `signSession({ userId, role, exp }, secret): Promise<string>` and `verifySession(cookie, secret): Promise<{ userId; role } | null>`. They use Web Crypto HMAC-SHA256, which works in middleware.
- Cookie `susica-admin` (httpOnly, secure, sameSite lax), valid 30 days.
- `newLoginToken(userId): Promise<string>`: 32 random bytes; the SHA-256 hash is stored, valid 15 min.
- `consumeLoginToken(raw)`: single use.
- At most 5 login mails per address per hour.
- `currentActor(): Promise<Actor & { name; email } | null>` for server components and actions.
- `sendMail({ to, subject, text }): Promise<void>`. A `MAIL_OUTBOX=dir` env writes `.txt` files instead, for local runs and tests.
- **Middleware rules:**
  - `/admin/**` except `/admin/prijava` needs a valid session, else redirect to `/admin/prijava`.
  - A valid session also passes the site's password gate.
  - `/api/admin/{prijava,veza}` are open.
- An unknown e-mail gets the same „Послали смо вам везу“ answer and no mail.

- [ ] **Step 1: Write the failing tests.**
  - `"a signed session verifies; a changed byte or an expired one does not"`.
  - `"a login token works once and not after 15 minutes"`: the store is mocked.
  - `"an unknown address gets the same answer and no mail"`.
  - `"the gate lets a signed-in admin through without the site cookie"`: call the middleware with a `NextRequest`.

- [ ] **Step 2: Run them and see them fail. Then implement.**

- [ ] **Step 3: Check in the browser** (dev server, `MAIL_OUTBOX`):
  1. sign in as the owner (`ADMIN_OWNER_EMAIL`, created on first sign-in if missing);
  2. open the link from the outbox file;
  3. land on `/admin`;
  4. sign out.

- [ ] **Step 4: Run the suite and `tsc`.** Commit with message `feat(admin): sign-in by e-mail link`.

---

### Task 5: The editor component

**Files:**
- Create: `components/admin/Editor.tsx` (client), `components/admin/editor/*` (nodes, marks, toolbar, link picker)
- Create: `app/admin/api/veze/route.ts`: GET `?q=` → up to 20 `{ target, label, kind }` from `getSite().registry.entities` (pages, houses, people)
- Test: `tests/admin/editor.test.tsx`

**Interfaces:**
- `<Editor value={DocNode} onChange={(d: DocNode) => void} />`.
- **Toolbar**, labels as in the mockup:
  - Подебљано, Курзив;
  - Наслов одељка, Цитат;
  - Веза;
  - Листа, Табела;
  - Поништи, Понови.
- „Веза“ opens a search field over `/admin/api/veze`.
- A `photo` node shows the existing photo (`/photos/<file>`) with its caption from the register. It cannot be edited in 6a, only moved or removed. Upload is 6b.
- A quote shows its source as an editable line under it.

- [ ] **Step 1: Write the failing test.** `"the editor shows a document and gives back the same document when nothing is typed"`: happy-dom, mount, read the `onChange`-free value through a ref.

- [ ] **Step 2: Implement it, then check in the browser.** On a real page (`/admin/strane/zivot/dom-kulture`, Task 6), check each toolbar button. Check that pasting from Word keeps bold, italic and paragraphs and drops the rest. Check that a picked link renders blue and underlined.

- [ ] **Step 3: Run the suite and `tsc`.** Commit with message `feat(admin): Word-like editor for wiki bodies`.

---

### Task 6: Admin screens for authors — pages, edit, preview, submit

**Files:**
- Create:
  - `app/admin/layout.tsx`: dark bar as in the mockup, with Стране, Моје измене, and for the owner Захтеви and Админи;
  - `app/admin/page.tsx` (redirect to `/admin/strane`);
  - `app/admin/strane/page.tsx`;
  - `app/admin/strane/[...path]/page.tsx`;
  - `app/admin/moje/page.tsx`;
  - `app/admin/actions.ts` (server actions);
  - `app/api/admin/pregled/route.ts`;
  - `lib/admin/overlay.ts`.
- Modify: `app/(novi)/layout.tsx` adds a fixed strip „Преглед нацрта — сајт још није промењен · Изађи из прегледа“ when draft mode is on.
- Test: `tests/admin/screens.test.tsx`

**Interfaces:**
- **Pages list:**
  - every editable file grouped by section, titled by its `title` (intros: „Атар — увод“, „Црква — увод“);
  - search by title;
  - status pill from `openDraftFor` / `lockedFor`: Објављено, Нацрт (ко · када), Чека одобрење 🔒, Враћено;
  - „Објављује се“ while the deployed file's blob SHA ≠ the latest PUBLISHED draft's content SHA.
- **Edit page:**
  - fields from `splitFile`, the body in `<Editor>`, „Последњи пут сачувано …“;
  - the base text is the deployed file, `baseSha = blobSha(that text)`;
  - an open RETURNED draft shows the owner's comment above the form.
- **Actions:** `saveDraft(path, form)`, `submitDraft(id)`, `discardDraft(id)`.
- **Preview:**
  - `GET /api/admin/pregled?d=<draftId>` checks that the actor may see that draft (its author or the owner);
  - it enables `draftMode()`, sets cookie `susica-nacrt=<draftId>` and redirects to the page's `hrefFor` (intros → `/atar`, `/crkva`; o-knjigama → `/o-knjigama`);
  - `GET /api/admin/pregled?izlaz=1` disables both.
- `lib/admin/overlay.ts` registers the provider: if `draftMode().isEnabled` and the cookie names a draft the session may see, the result is `Map([[draft.path, draft.content]])`, else empty.

- [ ] **Step 1: Write the failing tests.**
  - `"the pages list shows each editable file once with its state"`: store mocked.
  - `"saving with no change creates no draft"`.
  - `"preview of someone else's draft is refused for an editor and allowed for the owner"`.
  - `"without the draft cookie the overlay is empty even in draft mode"`.

- [ ] **Step 2: Implement, then walk it in the browser** (dev server, dev DB):
  1. as an editor, change a sentence on „Дом културе“ and save;
  2. Погледај: the real page shows the change and the strip;
  3. Изађи: the old text;
  4. Пошаљи на одобрење: the list shows 🔒;
  5. a second editor sees the page as locked;
  6. check at 375px width too.

- [ ] **Step 3: Run the suite and `tsc`.** Commit with message `feat(admin): authors edit, preview and submit pages`.

---

### Task 7: Owner review — diff, validation, approve or return, publish

**Files:**
- Create:
  - `lib/admin/diff.ts`, `lib/admin/github.ts`, `lib/admin/publish.ts`;
  - `app/admin/zahtevi/page.tsx`, `app/admin/zahtevi/[id]/page.tsx`.
- Modify: `app/admin/actions.ts`
- Test: `tests/admin/publish.test.ts`, `tests/admin/diff.test.ts`

**Interfaces:**
- `blobSha(text: string): string` = `sha1("blob " + byteLength + "\0" + text)`, the same as `git hash-object`.
- `wordDiff(before: string, after: string): { op: "=" | "+" | "-"; text: string }[]`, over the plain text of the rendered HTML, plus a separate list of changed fields (title, summary, sources).
- `github.getFile(path): Promise<{ sha: string; text: string }>` and `github.putFile(path, text, { baseSha, message, author: { name, email } }): Promise<{ commitSha: string }>`.
  - Path segments are URL-encoded (Cyrillic names come in 6d).
  - A 409/422 from GitHub becomes `ConflictError`.
- `validateDraft(draft): Promise<string[]>` = loaders' validation + `checkAll` with the overlay. These are errors only; warnings are not blocking.
- `publish(draft, owner)`:
  1. validate;
  2. `getFile`, and stop if the SHA ≠ `draft.baseSha` with „Страна је у међувремену промењена. Аутор треба да отвори нацрт поново.“;
  3. `putFile` with `joinFile(…, today)` and message `Садржај: <title> — <author>, одобрио <owner>`, the author as commit author;
  4. status PUBLISHED with `commitSha`;
  5. mail the author.
- `returnDraft(draft, owner, comment)`: comment required; status RETURNED, mail to the author with the comment.
- **Request screen:**
  - changed fields;
  - two columns before/after with inserted/removed words marked (green underline / red strike), stacked under 860px;
  - Погледај;
  - the validation list, or „Провера: све везе и подаци су у реду“;
  - Одобри и објави, Врати са коментаром.
- **Mails:**
  - submit: to the owner, „Нови захтев: <title> (<author>)“ with a link to the request;
  - approve: to the author, „Објављено: <title>“ and „на сајту за 2–3 минута“;
  - return: to the author, „Враћено: <title>“ with the comment.

- [ ] **Step 1: Write the failing tests.** GitHub and mail are stubbed.
  - `"blobSha matches git hash-object"`: compare with `git hash-object` run on a temp file.
  - `"a draft whose file changed on main is refused and nothing is written"`.
  - `"a draft with a dead wikilink is refused with the reason"`.
  - `"approval commits the joined file with today's updated date and mails the author"`.
  - `"a return without a comment is refused"`.
  - `"an editor cannot approve"`.
  - `wordDiff`: `"one changed word is one removal and one insertion"`.

- [ ] **Step 2: Implement.**

- [ ] **Step 3: Browser walk** against a GitHub stub (`GITHUB_REPO` unset → `github.ts` writes to `MAIL_OUTBOX/../commits/`):
  1. the owner opens the request from Task 6;
  2. sees the change marked;
  3. returns it with a comment;
  4. the author sees the comment, edits and resubmits;
  5. the owner approves.

- [ ] **Step 4: Run the suite and `tsc`.** Commit with message `feat(admin): owner reviews, approves and publishes through GitHub`.

---

### Task 8: Admins screen

**Files:**
- Create: `app/admin/admini/page.tsx`
- Modify: `app/admin/actions.ts`
- Test: in `tests/admin/rules.test.ts`

**Interfaces:**
- The screen lists name, e-mail, role and active.
- **Actions:** `addAdmin(name, email)`, owner only, sends a welcome mail with the sign-in address; `deactivateAdmin(id)`, owner only, cannot deactivate the owner.
- A deactivated admin's session stops working at the next request. `currentActor` checks `active`.
- Their open drafts stay visible to the owner, who can discard them.

- [ ] **Step 1: Write the failing tests.**
  - `"only the owner adds or deactivates admins"`.
  - `"a deactivated admin is signed out"`.
  - `"the owner cannot be deactivated"`.

- [ ] **Step 2: Implement, run the suite, and walk it in the browser.** Commit with message `feat(admin): owner manages admins`.

---

### Task 9: Ship-readiness — bundle, docs, preview deployment

**Files:**
- Modify: `next.config.ts`, `CLAUDE.md`, `docs/CHANGELOG.md`, `.env.example` (names only)

- [ ] **Step 1: Include the wiki and photos in every server function's bundle.** Set `outputFileTracingIncludes: { "/**": ["./wiki/**/*.md", "./public/photos/**/*"] }`. Check the size of a traced function (`.next/server/**/*.nft.json`): it must stay well under the 250 MB unzipped limit.

- [ ] **Step 2: Update the docs.**
  - CLAUDE.md:
    - an "Admin" section: routes, the draft flow, the wikiFs seam, publishing by GitHub commit, env names;
    - "pull before editing the wiki locally";
    - the dev-branch database rule.
  - CHANGELOG entry.

- [ ] **Step 3: Push the branch (not `main`) for a preview deployment.** This needs the owner's go-ahead for the push and the env set in Vercel Preview. Preview builds share the live database today and do not `db push`. So for this check, the branch's Preview env points `DATABASE_URL`/`POSTGRES_URL_NON_POOLING` at the dev branch, where Task 2 already pushed the tables. Then, on the preview URL:
  1. sign in;
  2. edit and preview a page: the draft is visible with the cookie;
  3. in a private window, the same URL shows the old text;
  4. submit and open the request.

  Do **not** approve on the preview: that commits to `main`. Approval is exercised against the stub in Task 7.

- [ ] **Step 4: Run the full suite, `tsc` and `pnpm build`.** Commit with message `chore(admin): bundle wiki for previews; document the admin`.
