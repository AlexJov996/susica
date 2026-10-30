import { readFileSync } from "node:fs";
import { beforeEach, expect, test } from "vitest";
import { blobSha } from "@/lib/admin/file";
import { publish, returnDraft, validateDraft, type PublishDeps } from "@/lib/admin/publish";
import type { Actor } from "@/lib/admin/rules";

process.env.SITE_DATA = "wiki"; // the trees from the wiki: no database in tests

const owner: Actor & { name: string; email: string } = { id: "o", role: "OWNER", name: "Александар", email: "urednik@primer.rs" };
const editor: Actor & { name: string; email: string } = { id: "d", role: "EDITOR", name: "Ђорђе Јевтић", email: "djordje@primer.rs" };
const PATH = "wiki/zivot/dom-kulture.md";
const disk = readFileSync(PATH, "utf-8");
const edited = disk.replace("а зидали су сушички мајстори и младићи.", "а зидали су сушички мајстори и младићи. Дом је обновљен 1985.");

let draft: { id: string; path: string; baseSha: string; content: string; authorId: string; status: string; author: { name: string; email: string } };
let commits: { path: string; text: string; baseSha: string; message: string; author: { name: string; email: string } }[];
let mails: { to: string; subject: string; text: string }[];
let statuses: { action: string; extra: Record<string, unknown> }[];
let remote: { sha: string; text: string };

const deps = (): PublishDeps => ({
  getDraft: async () => draft,
  setStatus: async (_id, _actor, action, extra = {}) => void statuses.push({ action, extra }),
  github: {
    getFile: async () => remote,
    commit: async (files, o) => {
      for (const f of files) commits.push({ path: f.path, text: String(f.content), baseSha: f.baseSha as string, ...o });
      return { commitSha: "c0ffee" };
    },
  },
  sendMail: async (m) => void mails.push(m),
  validate: validateDraft,
  today: () => "2026-11-02",
  origin: "https://susica.rs",
});

beforeEach(() => {
  draft = { id: "1", path: PATH, baseSha: blobSha(disk), content: edited, authorId: "d", status: "WAITING", author: { name: editor.name, email: editor.email } };
  commits = [];
  mails = [];
  statuses = [];
  remote = { sha: blobSha(disk), text: disk };
});

test("approval commits the joined file with today's updated date and mails the author", async () => {
  const r = await publish("1", owner, deps());
  expect(r).toMatchObject({ ok: true });
  expect(commits).toHaveLength(1);
  expect(commits[0]).toMatchObject({ path: PATH, baseSha: blobSha(disk), author: { name: "Ђорђе Јевтић", email: "djordje@primer.rs" } });
  expect(commits[0].message).toBe("Садржај: Дом културе — Ђорђе Јевтић, одобрио Александар");
  expect(commits[0].text).toContain("Дом је обновљен 1985.");
  expect(commits[0].text).toContain("\nupdated: 2026-11-02\n");
  expect(commits[0].text.replace("updated: 2026-11-02", "updated: 2026-10-29")).toBe(edited);
  expect(statuses).toEqual([{ action: "approve", extra: { commitSha: "c0ffee", content: commits[0].text } }]);
  expect(mails).toEqual([expect.objectContaining({ to: "djordje@primer.rs", subject: "Објављено: Дом културе" })]);
});

test("a draft whose file changed on main is refused and nothing is written", async () => {
  remote = { sha: "other", text: disk + "\nнешто ново" };
  const r = await publish("1", owner, deps());
  expect(r).toMatchObject({ ok: false, message: expect.stringContaining("Страна је у међувремену промењена") });
  expect(commits).toEqual([]);
  expect(statuses).toEqual([]);
});

test("a draft with a dead wikilink is refused with the reason", async () => {
  draft.content = edited.replace("Дом је обновљен 1985.", "Види [[letopis:nema-te-strane|овде]].");
  const r = await publish("1", owner, deps());
  expect(r.ok).toBe(false);
  expect(r.errors?.join("\n")).toContain("letopis:nema-te-strane");
  expect(commits).toEqual([]);
});

test("a draft that removes the title is refused", async () => {
  draft.content = edited.replace("title: Дом културе\n", "");
  const r = await publish("1", owner, deps());
  expect(r.ok).toBe(false);
  expect(r.errors?.join("\n")).toContain("title");
});

test("an editor cannot approve", async () => {
  const r = await publish("1", editor, deps());
  expect(r).toMatchObject({ ok: false, message: expect.stringContaining("уредник") });
  expect(commits).toEqual([]);
});

test("a return without a comment is refused; with one it reaches the author", async () => {
  expect(await returnDraft("1", owner, "  ", deps())).toMatchObject({ ok: false });
  expect(statuses).toEqual([]);
  expect(await returnDraft("1", owner, "Провери годину.", deps())).toMatchObject({ ok: true });
  expect(statuses).toEqual([{ action: "return", extra: { comment: "Провери годину." } }]);
  expect(mails[0]).toMatchObject({ to: "djordje@primer.rs", subject: "Враћено: Дом културе" });
  expect(mails[0].text).toContain("Провери годину.");
});

// ── pictures (phase 6b) ─────────────────────────────────────────────────────

const REG = "wiki/photos.md";
const register = readFileSync(REG, "utf-8");

function picturesDeps(state: { register: string; dropped: string[] }, draftId = "1", file = "admin/kamenolom-abc123.webp") {
  const base = deps();
  return {
    ...base,
    // the page shows the picture, so it is published with it
    getDraft: async () => ({ ...(await base.getDraft("1"))!, content: edited.replace("Дом је обновљен 1985.", `Дом је обновљен 1985.\n\n![[${file}]]\n`) }),
    github: {
      getFile: async (path: string) => (path === REG ? { sha: blobSha(state.register), text: state.register } : { sha: blobSha(disk), text: disk }),
      commit: async (files: { path: string; content: string | Buffer; baseSha?: string | null }[], o: { message: string; author: { name: string; email: string } }) => {
        for (const f of files) commits.push({ path: f.path, text: String(f.content), baseSha: f.baseSha as string, ...o });
        const reg = files.find((f) => f.path === REG);
        if (reg) state.register = String(reg.content);
        return { commitSha: "c0ffee" };
      },
    },
    images: async () => [{ file, data: Buffer.from([7, 7, 7]), caption: `Слика ${draftId}`, source: "Јевтић 2020", author: "" }],
    dropImages: async (id: string) => void state.dropped.push(id),
  } satisfies PublishDeps;
}

test("approving a page with a new picture commits page, picture and register together and frees the bytes", async () => {
  const state = { register, dropped: [] as string[] };
  const r = await publish("1", owner, picturesDeps(state));
  expect(r.ok).toBe(true);
  expect(commits.map((c) => c.path)).toEqual([PATH, "public/photos/admin/kamenolom-abc123.webp", REG]);
  expect(commits[1].baseSha).toBeNull();
  expect(commits[2].baseSha).toBe(blobSha(register));
  expect(commits[2].text).toContain("| admin/kamenolom-abc123.webp | Слика 1 | Јевтић 2020 |  |  |");
  expect(state.dropped).toEqual(["1"]);
});

test("a second draft's rows land after the first draft's rows", async () => {
  const state = { register, dropped: [] as string[] };
  await publish("1", owner, picturesDeps(state, "1", "admin/prva-aaaaaa.webp"));
  await publish("1", owner, picturesDeps(state, "2", "admin/druga-bbbbbb.webp"));
  const rows = state.register.split("\n").filter((l) => l.startsWith("| admin/"));
  expect(rows).toEqual(["| admin/prva-aaaaaa.webp | Слика 1 | Јевтић 2020 |  |  |", "| admin/druga-bbbbbb.webp | Слика 2 | Јевтић 2020 |  |  |"]);
});

test("a register draft whose rows changed on main is refused like a page", async () => {
  const base = deps();
  const r = await publish("1", owner, {
    ...base,
    getDraft: async () => ({ id: "1", path: REG, baseSha: blobSha(register), content: register.replace("| jevtic/1-02.webp |  |", "| jevtic/1-02.webp | Снег |"), authorId: "d", status: "WAITING", author: { name: "Ђорђе", email: "d@primer.rs" } }),
    github: { getFile: async () => ({ sha: "moved", text: register + "\n" }), commit: async () => ({ commitSha: "x" }) },
  });
  expect(r).toMatchObject({ ok: false, message: expect.stringContaining("Страна је у међувремену промењена") });
});
