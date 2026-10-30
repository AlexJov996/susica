import { readFileSync } from "node:fs";
import { beforeEach, expect, test, vi } from "vitest";
import { linkChanges } from "@/lib/admin/diff";
import { toDoc, toMarkdown, type DocNode } from "@/lib/admin/doc";
import { blobSha } from "@/lib/admin/file";
import { overlayFor } from "@/lib/admin/overlay-core";
import { publish, type PublishDeps } from "@/lib/admin/publish";
import { rebase } from "@/lib/admin/rebase";
import { unsafeMarkup } from "@/lib/admin/safety";
import { renderMarkdown } from "@/lib/content/load";

process.env.SITE_DATA = "wiki";

const p = (...content: DocNode[]): DocNode => ({ type: "doc", content: [{ type: "paragraph", content }] });
const t = (text: string, marks?: DocNode["marks"]): DocNode => (marks ? { type: "text", text, marks } : { type: "text", text });
const textOf = (n: DocNode): string => (n.text ?? "") + (n.content ?? []).map(textOf).join("");

// ── I-1: an editor's text cannot carry script ─────────────────────────────

test("text typed in the editor never becomes HTML on the site", () => {
  const md = toMarkdown(p(t(`<img src=x onerror="alert(1)"> и <cite>x</cite>`)));
  expect(renderMarkdown(md)).not.toMatch(/<img|<cite/);
  expect(textOf(toDoc(md))).toBe(`<img src=x onerror="alert(1)"> и <cite>x</cite>`);
});

test("a quote's source cannot carry HTML either", () => {
  const md = toMarkdown({ type: "doc", content: [{ type: "blockquote", attrs: { cite: `<img src=x onerror=alert(1)>` }, content: [{ type: "paragraph", content: [t("Цитат.")] }] }] });
  expect(renderMarkdown(md)).not.toContain("<img");
  expect(toDoc(md).content![0].attrs?.cite).toBe(`<img src=x onerror=alert(1)>`);
});

test("a web link with a script address is written as plain text", () => {
  expect(toMarkdown(p(t("кликни", [{ type: "link", attrs: { href: "javascript:alert(1)" } }])))).toBe("кликни");
  expect(toMarkdown(p(t("сајт", [{ type: "link", attrs: { href: "https://susica.rs/" } }])))).toBe("[сајт](https://susica.rs/)");
});

test("raw HTML other than <cite> and links that are not web or site links are unsafe", () => {
  expect(unsafeMarkup("> Цитат. <cite>Јевтић, 2020</cite>\n\n[сајт](https://a.rs) [x](/letopis) [y](#g)")).toEqual([]);
  expect(unsafeMarkup(`<img src=x onerror=alert(1)>`)).toHaveLength(1);
  expect(unsafeMarkup(`[x](javascript:alert(1))`)).toHaveLength(1);
  expect(unsafeMarkup(`[x]( javascript:alert(1))`)).toHaveLength(1);
});

test("an unsafe draft is not shown in a preview", async () => {
  const draft = { id: "1", path: "wiki/zivot/skola.md", content: "---\ntitle: x\n---\n<script>alert(1)</script>", authorId: "d", status: "WAITING" };
  expect((await overlayFor({ enabled: true, cookie: "1", actor: { id: "o", role: "OWNER" } }, { getDraft: async () => draft })).files).toEqual(new Map());
});

// ── I-2: the owner sees changed links ──────────────────────────────────────

test("a changed link target shows even when the words stay the same", () => {
  expect(linkChanges("Види [[zivot:skola|школу]] и [сајт](https://a.rs).", "Види [[zivot:crkva|школу]] и [сајт](https://b.rs).")).toEqual({
    removed: ["школу → zivot:skola", "сајт → https://a.rs"],
    added: ["школу → zivot:crkva", "сајт → https://b.rs"],
  });
  expect(linkChanges("[[a:b|x]]", "[[a:b|x]]")).toEqual({ removed: [], added: [] });
});

// ── I-3: a draft based on an old version moves onto the new one ───────────

test("an author's change moves onto a page that changed elsewhere, unless both touched the same place", () => {
  const base = "Први пасус.\n\nДруги пасус.\n\nТрећи пасус.\n";
  const draft = "Први пасус, измењен.\n\nДруги пасус.\n\nТрећи пасус.\n";
  const disk = "Први пасус.\n\nДруги пасус.\n\nТрећи пасус, са главног.\n";
  expect(rebase(base, draft, disk)).toBe("Први пасус, измењен.\n\nДруги пасус.\n\nТрећи пасус, са главног.\n");
  expect(rebase(base, draft, "Први пасус, другачије.\n\nДруги пасус.\n\nТрећи пасус.\n")).toBeNull();
});

// ── I-4: after the commit, the owner is told the truth ─────────────────────

const PATH = "wiki/zivot/dom-kulture.md";
const disk = readFileSync(PATH, "utf-8");
const owner = { id: "o", role: "OWNER" as const, name: "Уредник", email: "u@primer.rs" };
let commits: string[];
const deps = (over: Partial<PublishDeps> = {}): PublishDeps => ({
  getDraft: async () => ({ id: "1", path: PATH, baseSha: blobSha(disk), content: disk.replace("младићи.", "младићи. Ново."), authorId: "d", status: "WAITING", author: { name: "Ђорђе", email: "d@primer.rs" } }),
  setStatus: async () => undefined,
  github: { getFile: async () => ({ sha: blobSha(disk), text: disk }), commit: async (files) => (commits.push(...files.map((f) => f.path)), { commitSha: "c0ffee" }) },
  sendMail: async () => undefined,
  validate: async () => [],
  today: () => "2026-11-02",
  origin: "https://susica.rs",
  ...over,
});
beforeEach(() => (commits = []));

test("a mail that fails after the commit still reports the publication", async () => {
  const r = await publish("1", owner, deps({ sendMail: async () => { throw new Error("resend down"); } }));
  expect(commits).toEqual([PATH]);
  expect(r.ok).toBe(true);
  expect(r.message).toMatch(/објављен/i);
  expect(r.message).toMatch(/мејл/);
});

test("a draft decided meanwhile still reports the commit that was made", async () => {
  const r = await publish("1", owner, deps({ setStatus: async () => { throw new Error("Овај нацрт је већ решен."); } }));
  expect(commits).toEqual([PATH]);
  expect(r.ok).toBe(true);
  expect(r.message).toContain("c0ffee");
});

// ── I-5: what the editor can make survives the trip to the wiki ────────────

test("a line break or a bar inside a table cell keeps the table one row per line", () => {
  const doc: DocNode = {
    type: "doc",
    content: [{
      type: "table", attrs: { align: "|---|---|" },
      content: [
        { type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [t("а")] }] }, { type: "tableHeader", content: [{ type: "paragraph", content: [t("б")] }] }] },
        { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [t("x"), { type: "hardBreak" }, t("y | z")] }] }, { type: "tableCell", content: [{ type: "paragraph", content: [t("w")] }] }] },
      ],
    }],
  };
  const md = toMarkdown(doc);
  expect(md.split("\n")).toHaveLength(3);
  expect(renderMarkdown(md).match(/<td>/g)).toHaveLength(2);
});

test("a nested list item stays nested", () => {
  const li = (text: string, ...more: DocNode[]): DocNode => ({ type: "listItem", content: [{ type: "paragraph", content: [t(text)] }, ...more] });
  const md = toMarkdown({ type: "doc", content: [{ type: "bulletList", content: [li("а", { type: "bulletList", content: [li("б")] }), li("в")] }] });
  expect(md).toBe("- а\n  - б\n- в");
  expect(renderMarkdown(md)).toMatch(/<li>а\s*<ul>\s*<li>б<\/li>/);
});

test("stars, underscores and a leading # typed as text stay text", () => {
  for (const text of ["2 * 3 * 4", "име_презиме_село", "# није наслов", "1. није листа", "> није цитат", "[[zivot:skola]] није веза"]) {
    const md = toMarkdown(p(t(text)));
    expect(textOf(toDoc(md))).toBe(text);
    expect(renderMarkdown(md)).not.toMatch(/<(em|h1|ol|blockquote|a)\b/);
  }
});

// ── I-6: a preview reads the draft once per request ────────────────────────

test("a preview looks the draft up once per request, however many files the site reads", async () => {
  const calls = { draft: 0 };
  vi.resetModules();
  vi.doMock("react", async (orig) => {
    const real = await orig<typeof import("react")>();
    // a request's memo, as React gives server components
    return { ...real, cache: <F extends (...a: never[]) => unknown>(fn: F) => { let v: unknown; let done = false; return ((...a: never[]) => (done ? v : ((done = true), (v = fn(...a))))) as F; } };
  });
  vi.doMock("next/headers", () => ({ draftMode: async () => ({ isEnabled: true }), cookies: async () => ({ get: () => ({ value: "1" }) }) }));
  vi.doMock("@/lib/admin/auth", () => ({ currentActor: async () => ({ id: "d", role: "EDITOR" }) }));
  vi.doMock("@/lib/admin/store", () => ({ getDraft: async () => (calls.draft++, { id: "1", path: "wiki/zivot/skola.md", content: "x", authorId: "d", status: "DRAFT" }), draftImages: async () => [] }));
  await import("@/lib/admin/overlay");
  const { readWikiFile } = await import("@/lib/content/wikiFs");
  await Promise.all(Array.from({ length: 40 }, () => readWikiFile(`${process.cwd()}/wiki/zivot/skola.md`)));
  expect(calls.draft).toBe(1);
  vi.doUnmock("react");
  vi.doUnmock("next/headers");
  vi.doUnmock("@/lib/admin/auth");
  vi.doUnmock("@/lib/admin/store");
  vi.resetModules();
});
