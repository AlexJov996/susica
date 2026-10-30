# Faza 6b — Админ: слике — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admins can do three new things with pictures:
- upload a new picture and put it in a page's text or make it the page's main picture (`hero`);
- pick an existing picture from the register;
- correct the caption, source and author of any picture in the register.

All of it goes through the same draft → preview → request → approval flow as text. An approved picture is committed with its page in a single commit.

**Architecture:**
- **Upload.** The browser shrinks a picture before upload, to at most 2400 px. The server re-encodes it with sharp to WebP without metadata and stores it in a new `DraftImage` table, tied to the draft that uses it. Until approval it is served only to the draft's author and the owner, through `/api/admin/slika/...`.
- **Preview.** The draft overlay (`lib/content/wikiFs.ts`) learns about images: in a preview, `getPhoto` and the register see the draft's pictures and their rows.
- **Publishing** moves from the Contents API (one file per commit) to the Git Data API (one commit, several files). The commit holds the page text, every new picture under `public/photos/admin/`, and `wiki/photos.md`. Rows for new pictures are appended to the register as it is on `main` at that moment, so two drafts adding pictures never conflict.
- **The register** (`wiki/photos.md`) becomes an editable "page" of its own, edited through a table form, not the text editor. Each row is one line, so the existing line-based carry-over (rebase) keeps working.

**Tech Stack:** what 6a uses, plus `sharp` (already a dependency) and the GitHub Git Data API (blobs, trees, commits, refs).

**Spec:** `docs/superpowers/specs/2026-10-30-admin-panel-design.md`:
- §5.7 (pictures);
- §6 screens 3 and 5;
- §7 row 6b.

Builds on phase 6a (`lib/admin/**`, `app/admin/**`; CLAUDE.md "Admin").

## Global Constraints

- Every 6a constraint holds:
  - Serbian Cyrillic UI;
  - unchanged means unchanged;
  - never write the shared database from local work. Use a local Postgres or the Neon `dev` branch (`.env.dev`), and `SITE_DATA=wiki`.
  - production deploys only on the owner's word.
- **Pictures:**
  - format WebP, longest side ≤ 2400 px, quality 82;
  - EXIF, GPS and every other metadata removed;
  - an upload is ≤ 4 MB after the browser's shrink (Vercel's request limit is 4.5 MB).
- **Names:** `admin/<slug>-<6 hex>.webp`.
  - The slug comes from the caption, or failing that the file name, through `lib/parser/slugify.ts`, at most 40 characters.
  - The hex part is the first 6 characters of the image's sha256.
- **Register rows** keep the table's five columns `file | caption | source | author | skip`. A `|` inside a value is written as `\|`. Rows not touched keep their bytes.
- An unapproved picture never appears under `public/` and is never served to anyone but its draft's author and the owner.

## Review Focus

1. **A phone photo.** 12 MP, 6 MB; HEIC from an iPhone, or a PNG screenshot. It must either shrink and upload, or be refused with a Serbian message that says what to do. Covered in Task 2.
2. **Location in a picture's metadata** must not reach the site. Covered in Task 2.
3. **A discarded or returned-then-discarded draft** must take its pictures with it; no orphan bytes. Covered in Task 2 (cascade) and Task 5.
4. **Two drafts that both add pictures, approved one after the other.** The second must still append its rows to the register as the first left it, not overwrite it. Covered in Task 5.
5. **A preview with a draft picture.** The picture must show in the text and as the main picture for its author and the owner, and nowhere else. The page must not break when next/image meets an `/api/` address. Covered in Task 3.

---

### Task 1: One commit with several files

**Files:**
- Modify: `lib/admin/github.ts`, `lib/admin/publish.ts`
- Test: `tests/admin/github.test.ts`, `tests/admin/publish.test.ts`

**Interfaces:**
- `type CommitFile = { path: string; content: string | Buffer; baseSha?: string | null }`.
  - `baseSha` is a string: the file must still have that blob sha on `main`.
  - `baseSha` is `null`: the file must not exist yet.
  - `baseSha` is `undefined`: written as is (the register, merged before the call).
- `GitHub.commit(files: CommitFile[], o: { message; author }): Promise<{ commitSha: string }>`.
  - The steps: get the ref of `main`, then the tree, then check the guards, then create blobs (base64), a tree based on the head tree, a commit with the head as parent, then update the ref (`force: false`).
  - A guard that fails, or a 422 on the ref update, throws `ConflictError`.
- `GitHub.getFile(path)` stays.
- `putFile` is removed: `publish` calls `commit` with the page as a guarded file. Same messages as 6a.
- `githubStub.commit` writes every file into the stub directory under one commit id.

- [ ] **Step 1: Write the failing tests.** A fetch stub records each API call.
  - `"one commit carries the page, a new picture and the register"`.
  - `"a page that changed on main stops the commit before anything is written"`: no blob or tree calls are made.
  - `"a picture name that already exists on main is a conflict"`.
  - `"main moving between the check and the ref update is a conflict"`: the ref PATCH returns 422.
  - `"a path with Cyrillic letters is sent as is inside the tree"`.
  - The existing publish tests are adapted to `commit`.

- [ ] **Step 2: Run them and see them fail. Implement. Run the suite.** Commit with message `feat(admin): publish several files in one commit`.

---

### Task 2: Uploading a picture

**Files:**
- Modify: `prisma/schema.prisma`, `lib/admin/store.ts`, `app/admin/actions.ts`
- Create:
  - `lib/admin/images.ts` (pure parts plus sharp);
  - `components/admin/shrink.ts` (browser);
  - `app/api/admin/slika/[id]/route.ts`.
- Test: `tests/admin/images.test.ts`

**Interfaces:**
- **Model:** `DraftImage { id, draftId (→ Draft, onDelete: Cascade), file (admin/…webp) @unique, data Bytes, width Int, height Int, caption String, source String, author String, createdAt }`.
- `processUpload(bytes: Buffer, name: string, meta: { caption; source; author }): Promise<{ file; data; width; height } | { error: string }>`.
  - It runs sharp `rotate()` (applies the camera's orientation), then `resize` to fit inside 2400 px without enlarging, then `.webp({ quality: 82 })`. sharp drops metadata by default, so none is carried over.
  - It refuses anything sharp cannot read („Ова слика не може да се прочита; сачувајте је као JPEG или PNG па покушајте поново.“).
  - It refuses more than 4 MB („Слика је превелика…“).
- `shrinkImage(file: File): Promise<Blob>` in the browser draws the image to a canvas no larger than 2400 px and exports WebP at 0.85. A HEIC file the browser cannot decode is sent unchanged, so the server's message reaches the admin.
- `uploadImageAction(path: string, form: FormData): Promise<Result & { file?: string }>` needs a draft of `path` the actor holds. If there is none, the form's „Сачувај нацрт“ runs first; the client does this.
- `GET /api/admin/slika/[id]` serves the bytes to the draft's author and the owner (`canPreview`) with `Cache-Control: private, no-store`. Anyone else gets 404.
- A discarded draft deletes its images (`setStatus` discard deletes them; the cascade covers deleted drafts).

- [ ] **Step 1: Write the failing tests.**
  - `"a large photo comes back as WebP no wider than 2400 px"`: a 4000×3000 JPEG fixture made by sharp in the test.
  - `"location and camera data do not survive"`: input with EXIF GPS; output `metadata().exif` is undefined.
  - `"a sideways phone photo is turned upright"`: EXIF orientation 6 swaps width and height.
  - `"something that is not a picture is refused in Serbian"`.
  - `"the name comes from the caption and the picture's own hash"`: `admin/kuca-krstica-<6hex>.webp`; the same bytes give the same name.
  - `"a picture of someone else's draft is not served"`: the route handler is called with a mocked actor.

- [ ] **Step 2: Implement. Push the schema to a local or dev database only (6a rule). Run the suite.** Commit with message `feat(admin): upload pictures into a draft`.

---

### Task 3: Draft pictures in the preview and in the check

**Files:**
- Modify:
  - `lib/content/wikiFs.ts`, `lib/content/photos.ts`;
  - `lib/admin/overlay-core.ts`, `lib/admin/overlay.ts`;
  - `lib/links/check.ts`, `lib/links/checkAll.ts`, `lib/admin/publish.ts`;
  - `components/page/Figure.tsx`.
- Test: `tests/admin/preview-images.test.ts`

**Interfaces:**
- `wikiFs` gains `type ImageOverlay = Map<string, { src: string; width: number; height: number }>` (key: `admin/…webp`).
  - `setOverlayProvider` returns `{ files: Overlay; images: ImageOverlay }`.
  - `withOverlay(o, fn)` takes the same shape.
  - `overlayImage(file)` returns the entry or undefined.
- `getPhoto(file)`: an overlay image wins. Its src is `/api/admin/slika/<id>`, with the stored width and height. Its caption comes from the register, which the overlay has extended.
- `overlayFor` returns, for a previewable draft:
  - the draft text;
  - `wiki/photos.md` = the deployed register with the draft's new rows appended (`appendRows`, Task 5);
  - the images.
- `checkSite`/`checkAll` take `extraPhotos: Set<string>`; `validateDraft` passes the draft's image files.
- `Figure`: `unoptimized` when the src starts with `/api/`, because the image optimizer cannot send the admin's cookie.

- [ ] **Step 1: Write the failing tests.**
  - `"in a preview a draft picture has its caption, size and private address"`.
  - `"without the draft cookie the register and the pictures are as deployed"`.
  - `"a page that embeds its own draft picture passes the check; one that embeds a missing picture does not"`.
  - `"Figure does not send a draft picture through the image optimizer"`.

- [ ] **Step 2: Implement, run the suite, and walk it in the browser.**
  - Use the local server with the dev database.
  - Upload, embed and preview: the picture shows in the text and as the main picture.
  - In a private window, the page shows no picture.

  Commit with message `feat(admin): draft pictures show in previews and pass the check`.

---

### Task 4: Pictures in the editor and the main picture

**Files:**
- Modify:
  - `components/admin/Editor.tsx`, `components/admin/PageForm.tsx`;
  - `lib/admin/file.ts` (`Fields.hero`);
  - `app/admin/strane/[...path]/page.tsx`.
- Create:
  - `components/admin/PhotoPicker.tsx`;
  - `app/api/admin/slike/route.ts`: GET `?q=` returns up to 30 register rows plus the actor's draft images matching the caption or file.
- Test: `tests/admin/file.test.ts`, `tests/admin/editor.test.tsx`

**Interfaces:**
- **„🖼 Слика“ in the toolbar** opens `<PhotoPicker onPick={(file) => …}>`, with two tabs:
  - „Из регистра“: search, with thumbnails;
  - „Нова слика“: file field, caption (required), source (required, suggested „Јевтић 2020“), author.
- **Picking** inserts a `photo` node after the current block.
- **„Главна слика“** shows in the form for files whose collection has a main picture: letopis, atar, crkva, zivot, ljudi, `_crkva.md`.
  - It shows the current picture and two buttons, „Промени“ (the same picker) and „Уклони“.
  - `Fields.hero?: string | null`. `null` removes the key; `joinFile` edits only that line.
- **Captions in the editor** come from the register plus the draft's images.

- [ ] **Step 1: Write the failing tests.**
  - `"changing the main picture rewrites only the hero line; removing it drops the line"`.
  - `"a picked picture is written as its own line ![[admin/x.webp]]"`: the editor test inserts through the command the picker uses.
  - `"the picture search finds a register photo by a word of its caption"`.

- [ ] **Step 2: Implement, run the suite, and walk it in the browser.** Pick from the register, upload new, change and remove the main picture, at 375 px too. Commit with message `feat(admin): pictures and the main picture in the page form`.

---

### Task 5: The register as an editable page, and publishing pictures

**Files:**
- Create:
  - `lib/admin/register.ts`;
  - `app/admin/slike/page.tsx`;
  - `components/admin/RegisterForm.tsx`.
- Modify:
  - `lib/admin/file.ts` (`EDITABLE` adds `wiki/photos.md`);
  - `lib/admin/publish.ts`, `app/admin/actions.ts`;
  - `app/admin/zahtevi/[id]/page.tsx`;
  - `components/admin/AdminBar.tsx` (adds „Слике“).
- Test: `tests/admin/register.test.ts`, `tests/admin/publish.test.ts`

**Interfaces:**
- **`lib/admin/register.ts`:**
  - `readRows(raw): Row[]`;
  - `setRows(raw, edits: Map<file, Partial<Row>>): string`: only the edited rows' lines change, and `|` is escaped;
  - `appendRows(raw, rows: Row[]): string`: after the table's last row, skipping a file already present.
- **„Слике“ screen:**
  - every register row with a thumbnail and caption, source and author fields, plus „Не приказуј“ (`skip`);
  - search;
  - the same three buttons as a page, saving a draft of `wiki/photos.md` with `setRows`;
  - the same lock, preview, request and rebase as pages.
- **`publish` for a page draft with images:** the commit holds
  - the page (guarded);
  - each image (`baseSha: null`);
  - `wiki/photos.md`, which is `appendRows(main's current register, the draft's rows)`, read with `getFile` just before the commit.
- **`publish` for a register draft:** the register file only (guarded).
- **After a successful commit,** the draft's image bytes are deleted. The files now live in git.
- **Request screen:**
  - new pictures as thumbnails with caption, source and author;
  - for a register draft, a table of changed rows (before/after).
- **Mail texts** stay the same.

- [ ] **Step 1: Write the failing tests.**
  - `"editing one caption changes one line of the register"`.
  - `"a caption with a bar stays one cell"`.
  - `"appending a row keeps every other byte"`.
  - `"a second draft's rows land after the first draft's rows"`: two publishes in a row against a stub whose register changes between them.
  - `"approving a page with a new picture commits page, picture and register together and frees the bytes"`.
  - `"a register draft whose rows changed on main is refused like a page"`.

- [ ] **Step 2: Implement, run the suite, and walk it in the browser** (local database, GitHub stub):
  1. an author uploads a picture into a page and sends it;
  2. a second author corrects a caption on „Слике“ and sends it;
  3. the owner sees both requests with their pictures and rows, and approves both;
  4. the stub commits hold the right files.

  Commit with message `feat(admin): edit the photo register; publish pictures with their page`.

---

### Task 6: Ship-readiness

**Files:**
- Modify: `CLAUDE.md` (Admin: pictures, register, Git Data API), `docs/CHANGELOG.md`, `docs/BUGS.md` (if any)

- [ ] **Step 1: Run `pnpm build` with `SITE_DATA=wiki`.** Site pages must stay ○/●. Compare the traced size of one admin function with 6a's 50 MB.

- [ ] **Step 2: Preview walk.** It needs the owner's word for the push.
  1. Push `feat/admin-6b`.
  2. Point its Preview `DATABASE_URL`/`POSTGRES_URL_NON_POOLING` at the Neon `dev` branch (from `.env.dev`, as for 6a), then redeploy.
  3. Upload and preview a picture there; approval stays unexercised, because preview has no GitHub token.

- [ ] **Step 3: Run the suite, `tsc` and the build.** Commit with message `chore(admin): document pictures`. Then do the whole-branch review (executing-plans).
