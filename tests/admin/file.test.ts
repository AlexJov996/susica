import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import matter from "gray-matter";
import { expect, test } from "vitest";
import { blobSha, EDITABLE, joinFile, splitFile } from "@/lib/admin/file";

const real = (p: string) => readFileSync(join(process.cwd(), p), "utf-8");
const flow = `---\ntype: tema\ntitle: Кућа\nslug: kuca\nsummary: Кратко.\norder: 1\nsources: ["Крстић 1998, стр. 54", "Јевтић 2020"]\nupdated: 2026-10-29\n---\n\nТекст.\n`;

test("split then join without edits returns the same bytes", () => {
  for (const raw of [real("wiki/zivot/dom-kulture.md"), real("wiki/o-knjigama.md"), real("wiki/atar/_atar.md"), flow]) {
    const { fields, body } = splitFile(raw);
    expect(joinFile(raw, { fields, body })).toBe(raw);
  }
});

test("the fields and the body are read from the file", () => {
  const { fields, body } = splitFile(flow);
  expect(fields).toEqual({ title: "Кућа", summary: "Кратко.", sources: ["Крстић 1998, стр. 54", "Јевтић 2020"] });
  expect(body).toBe("Текст.");
});

test("changing the title rewrites only the title line", () => {
  const raw = real("wiki/zivot/dom-kulture.md");
  const { fields, body } = splitFile(raw);
  const out = joinFile(raw, { fields: { ...fields, title: "Дом културе у Сушици" }, body });
  const a = raw.split("\n");
  const b = out.split("\n");
  expect(b.length).toBe(a.length);
  expect(a.filter((l, i) => l !== b[i])).toEqual(["title: Дом културе"]);
  expect(matter(out).data.title).toBe("Дом културе у Сушици");
});

test("a summary with a colon or quotes stays valid YAML", () => {
  const { fields, body } = splitFile(flow);
  const summary = `Он рече: „Ово је 'наше' село“ — и #оде.`;
  expect(matter(joinFile(flow, { fields: { ...fields, summary }, body })).data.summary).toBe(summary);
});

test("sources keep their list, and a changed list is written as a list", () => {
  const raw = real("wiki/zivot/dom-kulture.md");
  const { fields, body } = splitFile(raw);
  const out = joinFile(raw, { fields: { ...fields, sources: ["Јевтић 2020, део 2"] }, body });
  expect(matter(out).data.sources).toEqual(["Јевтић 2020, део 2"]);
  expect(matter(out).data.hero).toBe("jevtic/2-32.webp");
});

test("updated is set on publish only where the file has it", () => {
  const { fields, body } = splitFile(flow);
  expect(joinFile(flow, { fields, body }, "2026-11-02")).toContain("\nupdated: 2026-11-02\n");
  const without = flow.replace("updated: 2026-10-29\n", "");
  expect(joinFile(without, splitFile(without), "2026-11-02")).not.toContain("updated");
});

test("a changed body keeps the file's blank lines around it", () => {
  const { fields } = splitFile(flow);
  expect(joinFile(flow, { fields, body: "Нов текст." })).toBe(flow.replace("Текст.", "Нов текст."));
});

test("the narrative files, the two intros, the books page and the houses are editable; the clan index and the rest are not", () => {
  for (const p of ["wiki/zivot/skola.md", "wiki/letopis/1455-defter.md", "wiki/atar/_atar.md", "wiki/crkva/_crkva.md", "wiki/o-knjigama.md", "wiki/dokumenti/nusic.md", "wiki/photos.md", "wiki/brojevi/popisi.md", "wiki/spomen/a.md", "wiki/recnik.md"]) expect(EDITABLE(p)).toBe(true);
  for (const p of ["wiki/families/_index.md", "wiki/zivot/../families/x.md", "wiki/zivot/_x.md"]) expect(EDITABLE(p)).toBe(false);
  expect(EDITABLE("wiki/families/x.md")).toBe(true);
});

test("blobSha matches git hash-object", () => {
  const dir = mkdtempSync(join(tmpdir(), "sha-"));
  const text = real("wiki/zivot/dom-kulture.md");
  writeFileSync(join(dir, "f"), text);
  expect(blobSha(text)).toBe(execFileSync("git", ["hash-object", join(dir, "f")]).toString().trim());
});

test("changing the main picture rewrites only the hero line; removing it drops the line", () => {
  const raw = real("wiki/zivot/dom-kulture.md");
  const { fields, body } = splitFile(raw);
  expect(fields.hero).toBe("jevtic/2-32.webp");
  const changed = joinFile(raw, { fields: { ...fields, hero: "admin/dom-abc123.webp" }, body });
  expect(raw.split("\n").filter((l, i) => l !== changed.split("\n")[i])).toEqual(["hero: jevtic/2-32.webp"]);
  const removed = joinFile(raw, { fields: { ...fields, hero: null }, body });
  expect(removed).toBe(raw.replace("hero: jevtic/2-32.webp\n", ""));
  const added = joinFile(removed, { fields: { ...splitFile(removed).fields, hero: "jevtic/1-01.webp" }, body });
  expect(matter(added).data.hero).toBe("jevtic/1-01.webp");
});
