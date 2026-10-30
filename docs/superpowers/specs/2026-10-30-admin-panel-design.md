# Админ део — design

**Date:** 2026-10-30
**Status:** draft for the owner's review

## 1. Intent

Đorđe and Nebojša Jevtić, the authors of the 2020 book, and later two or three more people, must be able to correct anything they don't like on the site. Nothing they save goes live until the owner (Aleksandar) approves it.

The admins are not technical. "Simple" means:
- a Serbian Cyrillic admin with large type;
- a text editor that works like Word;
- no Markdown, YAML or `[[…]]` ever shown to them.

## 2. Goals

1. **Admins can edit everything:**
   - text pages: their text, title, short description and sources;
   - pictures and their captions;
   - structured content: spomen lists, number tables, the glossary;
   - family trees: people, years, spouses, who is whose child, and the house description;
   - Krstić's part as well as their own.
2. **Every save is a draft.** The live site does not change.
3. **Preview.** An admin can open the real site page with their draft applied, visible only to them (and to the owner).
4. **One request is one page,** or one house for trees. The owner approves or returns each request separately. A returned request carries the owner's comment, and the admin can fix it and send it again.
5. **The owner sees the change before approving:** before and after, with changes marked, plus the same preview.
6. **E-mail.** The owner gets a mail for each new request. The admin gets a mail when their request is approved or returned.
7. **A page with an open request is locked** for everyone else until it is decided. Two people never edit the same page at once.
8. **Every change is attributed.** It is known who changed what and when, and who approved it.

## 3. Non-goals and anti-goals

- **Non-goal:** editing directly on the live page (in-place editing). The user chose a separate admin area.
- **Non-goal:** roles beyond the two below, and per-section permissions.
- **Non-goal:** creating whole new sections or new page types.
- **Anti-goal:** an approved change that breaks the site. A dead link, a missing photo or broken frontmatter must be caught at approval, never by a failed production build.
- **Anti-goal:** an editor that silently rewrites what it did not touch. Opening a page and saving it unchanged must produce no change. The book's quotes, their `<cite>` attribution, wikilinks and photo embeds must survive the round trip byte for byte.
- **Anti-goal:** a second source of truth. The content stays in `wiki/` in git.

## 4. Decisions (owner's)

- Admins: about four, plus the owner. Only the owner approves.
- Scope: everything (§2.1).
- A separate admin area, not editing on the page.
- The editor has Word's basic formatting.
- The approval screen shows before/after and a preview.
- One request per page.
- E-mail both ways.
- The look: the site's type and gold on a light ground, large and readable. The second mockup in `.superpowers/brainstorm/` is the direction.

## 5. Decisions (builder's calls, open to the owner's veto)

### 5.1 Where things live
- **Published content stays in `wiki/`.** Approval writes the changed file to `main` on GitHub (`github.com/AlexJov996/susica`) through the GitHub API. The existing push-to-deploy then publishes it in about two to three minutes.
  - The commit's author is the admin who wrote the change; its message names the page and the approver.
  - The Obsidian vault, `check:links`, git history and the deploy all keep working unchanged.
  - The owner pulls before editing the wiki locally.
- **Drafts, requests, accounts and comments live in Postgres,** in new tables. The changes are additive, so `prisma db push` on the production build adds them without touching Family/Person.
- **A draft is the whole new text of one wiki file,** plus the git blob SHA of the file it started from.
  - At approval, the file on `main` must still have that SHA.
  - If someone else changed the page meanwhile, approval stops with „Страна је у међувремену промењена“ and the admin rebases the draft: the admin sees the new version and redoes their change.

### 5.2 Preview
- Next.js **draft mode.** „Погледај“ turns draft mode on for that browser and opens the real page.
- In draft mode, the loaders read the draft file's text in place of the file on disk. Every other file comes from the deployed bundle.
- A single seam, `readWikiFile()`, does this, so every page, link, backlink and chart sees the draft exactly as the build would.
- The wiki and the photos must be in the serverless bundle (`outputFileTracingIncludes`).

### 5.3 Validation at approval
Approval runs, in the server, against the site with the draft applied:
- the loaders' frontmatter validation;
- `checkSite`, the same check as `pnpm check:links`;
- for trees, `check:families`.

Any error blocks approval and is shown in Serbian next to the request.

### 5.4 Accounts and login
- Login is by e-mail link: the admin types their address and gets a one-time link valid for 15 minutes. There are no passwords to forget.
- The session is an HMAC-signed cookie valid for 30 days.
- Accounts are created by the owner in the admin area (name and e-mail). The owner's account comes from `ADMIN_OWNER_EMAIL`.
- A signed-in admin passes the site's password gate, so preview works without the site password.

### 5.5 E-mail
- **Resend,** installed from the Vercel Marketplace (`resend/resend-email`, the only messaging product the marketplace lists).
- From address `admin@susica.rs`; the domain is verified in Resend.

### 5.6 Editor
- **Tiptap (ProseMirror)** with the toolbar from the mockup:
  - bold, italic;
  - section heading;
  - quote with source;
  - link;
  - picture;
  - list, table;
  - undo/redo.
- Our own Markdown parser and serializer handle the wiki's dialect:
  - `[[collection:slug|label]]`, `[[kuca/slug|Име]]` and `[[!plain]]` are a link mark, shown blue and underlined; the admin picks the target from a search of pages and people;
  - `![[jevtic/1-08.webp]]` is a picture node showing the photo and its caption;
  - `> … <cite>…</cite>` is a quote node with a source field;
  - GFM tables are table nodes.
- **Round-trip rule:** for every existing wiki body, parse then serialize equals the original. A test runs this over the whole `wiki/`.

### 5.7 Pictures
- Uploads are shrunk in the browser to at most 2400 px and sent as WebP. That keeps them under Vercel's 4.5 MB request limit.
- They are stored in the draft (Postgres `bytea`) until approval.
- Approval commits them to `public/photos/admin/<slug>.webp` and adds their row to `wiki/photos.md`, in the same commit as the page.
- No Blob store is needed.

### 5.8 Family trees
- Production switches to reading the trees from `wiki/families` (the existing `SITE_DATA=wiki` path, `familiesFromWiki`). A tree edit is then a wiki file edit like any other, and `pnpm db:seed` is retired.
- The tree editor:
  - shows the house as an indented list of people;
  - each person opens a form: name, nickname, years, spouse and years, note, and "fell in the war";
  - buttons add a child and move a person up or down.
- The file's `## Породично стабло` bullets are regenerated from that list, and the rest of the file (description, „Напомене о читању“, frontmatter) is kept.
- A renamed person changes their URL. Approval then lists the pages that named the old address, through `checkSite`.

## 6. Screens

1. **Пријава:** an e-mail field, then „Послали смо вам везу на …“.
2. **Стране:** sections, search, and a status per page:
   - Објављено (published);
   - Нацрт (draft, with who and when);
   - Чека одобрење (waiting for approval, 🔒);
   - Враћено (returned, with the comment).
3. **Измена стране:** title, short description, text editor, sources, the type's other fields, and three buttons: Сачувај нацрт, Погледај, Пошаљи на одобрење.
4. **Стабла:** list of houses, then the tree editor.
5. **Слике:** the photo register; upload, and edit caption, source and author.
6. **Моје измене:** the admin's drafts and requests with their state.
7. **Захтеви** (owner only):
   - a list of waiting requests;
   - each opens to before/after with changes marked, Погледај, the validation result, Одобри, and Врати са коментаром.
8. **Админи** (owner only): add or deactivate an admin.

## 7. Phases

| Phase | Delivers |
|---|---|
| **6a Темељ** | Login, accounts, admin shell, page list, editing text pages (body, title, summary, sources), drafts, preview, requests, approval with diff and validation, e-mails, publishing through GitHub. Covers letopis, atar, crkva, zivot, ljudi and dokumenti, the two intros and o-knjigama. |
| **6b Слике** | Upload, captions and the photo register, pictures in text, a page's main picture (`hero`). |
| **6c Структуре** | Forms for the rest of the frontmatter: years, places, documents, related, person. Also spomen names, number tables and glossary words. |
| **6d Стабла** | Trees read from the wiki in production, the tree editor, and the house description. |

Each phase ships on its own and is usable.

## 8. What the owner must do (cannot be done by the builder)

1. **Resend.** Create the account through `vercel integration add resend/resend-email` and finish it in the browser. Then verify `susica.rs` in Resend by adding the DNS records it shows.
2. **GitHub token.** Create a fine-grained personal access token with `Contents: read and write` on `AlexJov996/susica` only. Store it in Vercel as `GITHUB_TOKEN` (production + preview).
3. **Session secret.** Set `ADMIN_SESSION_SECRET` (any long random string) and `ADMIN_OWNER_EMAIL` in Vercel.
4. **Development database.** Create a Neon branch for development, so local testing of the admin never writes to the live database. Put its URL in the local `.env`.
5. **Admins' addresses.** Give the e-mail addresses of Đorđe, Nebojša and the others.

## 9. Left to the builder

- Exact layouts within the mockup's direction.
- The diff algorithm: word-level on the rendered text, shown as two columns on desktop and stacked on a phone.
- Rate limiting of login mails: at most 5 per address per hour.
- Draft autosave interval.
