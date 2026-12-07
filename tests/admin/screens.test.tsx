import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { toDoc } from "@/lib/admin/doc";
import { contentFor } from "@/lib/admin/edit";
import { blobSha, splitFile } from "@/lib/admin/file";
import { overlayFor } from "@/lib/admin/overlay-core";
import { editableFiles, hrefForPath, listRows } from "@/lib/admin/pages";
import { canPreview, type Actor } from "@/lib/admin/rules";

const owner: Actor = { id: "o", role: "OWNER" };
const djordje: Actor = { id: "d", role: "EDITOR" };
const nebojsa: Actor = { id: "n", role: "EDITOR" };

test("the pages list shows each editable file once with its state", async () => {
  const files = await editableFiles();
  expect(files.length).toBe(110 + 8 + 8 + 1 + 36); // 6c: memorial groups, number tables, the glossary; 6d: the houses (35 of Krstić, Петровић from Милић 2024)
  expect(new Set(files.map((f) => f.path)).size).toBe(files.length);
  expect(files.find((f) => f.path === "wiki/atar/_atar.md")).toMatchObject({ section: "Атар", title: "Атар — увод" });
  expect(files.find((f) => f.path === "wiki/zivot/dom-kulture.md")).toMatchObject({ section: "Живот", title: "Дом културе" });

  const disk = (p: string) => readFileSync(p, "utf-8");
  const open = new Map([
    ["wiki/zivot/dom-kulture.md", { id: "1", authorId: "d", author: { name: "Ђорђе Јевтић" }, status: "DRAFT", updatedAt: new Date() }],
    ["wiki/zivot/skola.md", { id: "2", authorId: "d", author: { name: "Ђорђе Јевтић" }, status: "WAITING", updatedAt: new Date() }],
    ["wiki/zivot/kuca.md", { id: "3", authorId: "n", author: { name: "Небојша Јевтић" }, status: "RETURNED", updatedAt: new Date() }],
  ]);
  const just = new Date(Date.now() - 60_000);
  const published = new Map([["wiki/zivot/svadbe.md", { content: "нови текст", decidedAt: just }]]);
  const rows = listRows(files, open as never, published, nebojsa, disk);
  const row = (p: string) => rows.find((r) => r.path === p)!;
  expect(row("wiki/zivot/dom-kulture.md")).toMatchObject({ state: "draft", label: "Нацрт", locked: "Ђорђе Јевтић ради на нацрту" });
  expect(row("wiki/zivot/skola.md")).toMatchObject({ state: "wait", label: "Чека одобрење", locked: "Ђорђе Јевтић: чека одобрење" });
  expect(row("wiki/zivot/kuca.md")).toMatchObject({ state: "ret", label: "Враћено", locked: null });
  expect(row("wiki/zivot/svadbe.md")).toMatchObject({ state: "publishing", label: "Објављује се" });
  expect(row("wiki/letopis/1455-defter.md")).toMatchObject({ state: "pub", label: "Објављено", locked: null });
});

test("a published change that the deploy already carries, or an old one, shows as published", async () => {
  const files = (await editableFiles()).filter((f) => f.path === "wiki/zivot/svadbe.md");
  const disk = (p: string) => readFileSync(p, "utf-8");
  const same = new Map([["wiki/zivot/svadbe.md", { content: disk("wiki/zivot/svadbe.md"), decidedAt: new Date() }]]);
  const old = new Map([["wiki/zivot/svadbe.md", { content: "друго", decidedAt: new Date(Date.now() - 3 * 3_600_000) }]]);
  expect(listRows(files, new Map(), same, djordje, disk)[0].state).toBe("pub");
  expect(listRows(files, new Map(), old, djordje, disk)[0].state).toBe("pub");
});

test("each file leads to its page on the site", () => {
  const disk = (p: string) => readFileSync(p, "utf-8");
  expect(hrefForPath("wiki/zivot/dom-kulture.md", disk("wiki/zivot/dom-kulture.md"))).toBe("/zivot/dom-kulture");
  expect(hrefForPath("wiki/atar/_atar.md", disk("wiki/atar/_atar.md"))).toBe("/atar");
  expect(hrefForPath("wiki/crkva/_crkva.md", disk("wiki/crkva/_crkva.md"))).toBe("/crkva");
  expect(hrefForPath("wiki/o-knjigama.md", disk("wiki/o-knjigama.md"))).toBe("/o-knjigama");
});

test("saving with no change creates no draft", () => {
  const raw = readFileSync("wiki/zivot/dom-kulture.md", "utf-8");
  const { fields, body } = splitFile(raw);
  expect(contentFor(raw, raw, fields, toDoc(body))).toBeNull();
  const changed = contentFor(raw, raw, { ...fields, title: "Дом" }, toDoc(body));
  expect(changed).toContain("title: Дом\n");
  expect(blobSha(changed!)).not.toBe(blobSha(raw));
});

test("preview of someone else's draft is refused for an editor and allowed for the owner", () => {
  const draft = { authorId: "d", status: "WAITING" };
  expect(canPreview(djordje, draft)).toBe(true);
  expect(canPreview(owner, draft)).toBe(true);
  expect(canPreview(nebojsa, draft)).toBe(false);
  expect(canPreview(djordje, { authorId: "d", status: "DISCARDED" })).toBe(false);
});

test("without the draft cookie the overlay is empty even in draft mode", async () => {
  const draft = { id: "1", path: "wiki/zivot/skola.md", content: "x", authorId: "d", status: "DRAFT" };
  const deps = { getDraft: async (id: string) => (id === "1" ? draft : null) };
  expect((await overlayFor({ enabled: true, cookie: undefined, actor: djordje }, deps)).files).toEqual(new Map());
  expect((await overlayFor({ enabled: false, cookie: "1", actor: djordje }, deps)).files).toEqual(new Map());
  expect((await overlayFor({ enabled: true, cookie: "1", actor: null }, deps)).files).toEqual(new Map());
  expect((await overlayFor({ enabled: true, cookie: "1", actor: nebojsa }, deps)).files).toEqual(new Map());
  expect((await overlayFor({ enabled: true, cookie: "1", actor: djordje }, deps)).files).toEqual(new Map([["wiki/zivot/skola.md", "x"]]));
});
