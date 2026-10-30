// @vitest-environment happy-dom
import { readdirSync, readFileSync } from "node:fs";
import matter from "gray-matter";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { parse } from "yaml";
import { expect, test } from "vitest";
import { TableEditor } from "@/components/admin/TableEditor";
import { fromGridLenient, nextColumnKey, toGrid, type Table } from "@/lib/admin/cells";
import { blobSha } from "@/lib/admin/file";
import { writeValues } from "@/lib/admin/frontmatter";
import { publish, type PublishDeps } from "@/lib/admin/publish";
import { readValues, specsFor } from "@/lib/admin/schema";
import { valuesFromClient } from "@/lib/admin/values";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
process.env.SITE_DATA = "wiki";

const front = (raw: string) => (parse(/^---\n([\s\S]*?)\n---/.exec(raw)![1]) ?? {}) as Record<string, unknown>;
const COLLECTIONS = ["letopis", "atar", "crkva", "zivot", "ljudi", "dokumenti", "spomen", "brojevi"];
const files = [...COLLECTIONS.flatMap((c) => readdirSync(`wiki/${c}`).filter((f) => f.endsWith(".md")).map((f) => `wiki/${c}/${f}`)), "wiki/recnik.md"];

// ── C-1: a picture uploaded into a data field is published ────────────────

test("a new facsimile chosen in the document's data is committed with the page", async () => {
  const PATH = "wiki/dokumenti/defter-1455.md";
  const disk = readFileSync(PATH, "utf-8");
  const data = front(disk);
  const specs = specsFor(PATH, data);
  const content = writeValues(disk, specs, { ...readValues(specs, data), image: "admin/defter-aaaaaa.webp" });
  const committed: string[] = [];
  const deps: PublishDeps = {
    getDraft: async () => ({ id: "1", path: PATH, baseSha: blobSha(disk), content, authorId: "d", status: "WAITING", author: { name: "Ђ", email: "d@p.rs" } }),
    setStatus: async () => undefined,
    github: { getFile: async (p) => (p === "wiki/photos.md" ? { sha: "r", text: readFileSync("wiki/photos.md", "utf-8") } : { sha: blobSha(disk), text: disk }), commit: async (fs) => (committed.push(...fs.map((f) => f.path)), { commitSha: "c" }) },
    sendMail: async () => undefined,
    validate: async () => [],
    today: () => "2026-11-02",
    origin: "https://susica.rs",
    images: async () => [{ file: "admin/defter-aaaaaa.webp", data: Buffer.from([1]), caption: "Дефтер", source: "Јевтић 2020", author: "" }],
    dropImages: async () => undefined,
  };
  const r = await publish("1", { id: "o", role: "OWNER", name: "У", email: "u@p.rs" }, deps);
  expect(r.ok).toBe(true);
  expect(committed).toContain("public/photos/admin/defter-aaaaaa.webp");
});

test("a document whose facsimile is missing is refused at approval", async () => {
  const { validateDraft } = await import("@/lib/admin/publish");
  const PATH = "wiki/dokumenti/defter-1455.md";
  const disk = readFileSync(PATH, "utf-8");
  const specs = specsFor(PATH, front(disk));
  const content = writeValues(disk, specs, { ...readValues(specs, front(disk)), image: "admin/nema-000000.webp" });
  expect((await validateDraft({ path: PATH, content })).join("\n")).toContain("admin/nema-000000.webp");
});

// ── I-2: an untouched form changes nothing, through the real client path ──

test("every file's data sent back by the browser unchanged gives the same bytes", () => {
  const changed = files.filter((path) => {
    const raw = readFileSync(path, "utf-8");
    const data = front(raw);
    const specs = specsFor(path, data);
    const sent = valuesFromClient(path, data, JSON.stringify(readValues(specs, data)));
    return writeValues(raw, specs, sent) !== raw;
  });
  expect(changed).toEqual([]);
});

// ── I-3: what is written reads back the same in the site's YAML reader ────

test("a note that looks like a date, a time or a number stays text on the site", () => {
  const raw = readFileSync("wiki/spomen/1999.md", "utf-8");
  const specs = specsFor("wiki/spomen/1999.md", front(raw));
  const values = readValues(specs, front(raw));
  const notes = ["2000-02-18", "12:30", "1_000", "yes", "~"];
  const names = notes.map((note, i) => ({ name: `Име ${i}`, note }));
  const out = writeValues(raw, specs, { ...values, names });
  expect(matter(out).data.names.map((n: { note: unknown }) => n.note)).toEqual(notes);
});

// ── I-6: automatic linking is on unless a file says otherwise ──────────────

test("a place without autolink shows it on, and saving it untouched keeps the key absent", () => {
  const path = readdirSync("wiki/atar").map((f) => `wiki/atar/${f}`).find((p) => !p.includes("/_") && !/^autolink:/m.test(readFileSync(p, "utf-8")))!;
  const raw = readFileSync(path, "utf-8");
  const data = front(raw);
  const specs = specsFor(path, data);
  expect(readValues(specs, data).autolink).toBe(true);
  const sent = valuesFromClient(path, data, JSON.stringify({ ...readValues(specs, data), autolink: true }));
  expect(writeValues(raw, specs, sent)).toBe(raw);
  expect(matter(writeValues(raw, specs, valuesFromClient(path, data, JSON.stringify({ ...readValues(specs, data), autolink: false })))).data.autolink).toBe(false);
});

// ── I-4, I-5, I-7: the table grid ──────────────────────────────────────────

const iseljeni = (): Table => {
  const d = matter(readFileSync("wiki/brojevi/iseljeni.md", "utf-8")).data;
  return { columns: d.columns, rows: d.rows, total: d.total, chart: d.chart, notes: d.notes };
};

test("after one bad cell, other cell edits still reach the table, and only the bad cell is marked", () => {
  const t = iseljeni();
  const num = t.columns.findIndex((c) => c.num && c.key !== "rb");
  const grid = toGrid(t);
  grid[0][num] = "око 5";
  grid[1][num] = "21";
  const { table, errors } = fromGridLenient(grid, t);
  expect(table.rows[1][t.columns[num].key]).toBe(21);
  expect(table.rows[0][t.columns[num].key]).toBe(t.rows[0][t.columns[num].key]);
  expect(Object.keys(errors)).toEqual([`0:${num}`]);
});

test("a new column never takes the key of an existing one", () => {
  expect(nextColumnKey([{ key: "a", label: "А" }, { key: "kolona3", label: "Н" }])).toBe("kolona1");
  expect(nextColumnKey([{ key: "kolona1", label: "" }, { key: "kolona2", label: "" }])).toBe("kolona3");
});

test("notes can be typed with spaces and new lines", async () => {
  const t = iseljeni();
  let last: Record<string, unknown> = t as never;
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(<TableEditor value={t as never} onChange={(v) => (last = v)} />));
  const area = el.querySelector("textarea")!;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  for (const text of ["нова ", "нова белешка", "нова белешка\n", "нова белешка\nдруга"]) {
    await act(async () => {
      setter.call(area, text);
      area.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(area.value).toBe(text);
  }
  expect(last.notes).toEqual(["нова белешка", "друга"]);
  await act(async () => root.unmount());
});
