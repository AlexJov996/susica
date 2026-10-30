import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { overlayFor } from "@/lib/admin/overlay-core";
import { appendRows, readRows } from "@/lib/admin/register";
import { getPhoto, loadPhotos } from "@/lib/content/photos";
import { withOverlay } from "@/lib/content/wikiFs";
import { checkSite } from "@/lib/links/check";
import { assembleSite } from "@/lib/links/site";
import { Figure } from "@/components/page/Figure";

const register = readFileSync("wiki/photos.md", "utf-8");
const row = { file: "admin/kuca-abc123.webp", caption: "Кућа Крстића | двориште", source: "Јевтић 2020", author: "Небојша Јевтић", skip: false };

test("a new row goes after the table's last row and keeps every other byte; a bar stays inside its cell", () => {
  const out = appendRows(register, [row]);
  const lines = out.split("\n");
  const last = register.split("\n").filter((l) => l.startsWith("|")).length;
  expect(out.replace(`| admin/kuca-abc123.webp | Кућа Крстића \\| двориште | Јевтић 2020 | Небојша Јевтић |  |\n`, "")).toBe(register);
  expect(lines.filter((l) => l.startsWith("|"))).toHaveLength(last + 1);
  expect(readRows(out).find((r) => r.file === row.file)).toEqual(row);
  expect(appendRows(out, [row])).toBe(out);
});

test("in a preview a draft picture has its caption, size and private address", async () => {
  const photo = await withOverlay({ files: new Map([["wiki/photos.md", appendRows(register, [row])]]), images: new Map([[row.file, { src: "/api/admin/slika/i1", width: 1200, height: 800 }]]) }, () => getPhoto(row.file));
  expect(photo).toMatchObject({ src: "/api/admin/slika/i1", width: 1200, height: 800, caption: "Кућа Крстића | двориште", author: "Небојша Јевтић" });
  expect((await loadPhotos()).has(row.file)).toBe(false);
  expect(await getPhoto(row.file)).toBeNull();
});

test("the overlay of a previewable draft carries its pictures and their register rows; without the draft cookie, nothing", async () => {
  const draft = { id: "1", path: "wiki/zivot/skola.md", content: "---\ntitle: Школа\n---\n![[admin/kuca-abc123.webp]]", authorId: "d", status: "DRAFT" };
  const deps = {
    getDraft: async () => draft,
    draftImages: async () => [{ id: "i1", file: row.file, width: 1200, height: 800, caption: row.caption, source: row.source, author: row.author }],
    register: async () => register,
  };
  const on = await overlayFor({ enabled: true, cookie: "1", actor: { id: "d", role: "EDITOR" } }, deps);
  expect(on.files.get("wiki/zivot/skola.md")).toBe(draft.content);
  expect(readRows(on.files.get("wiki/photos.md")!).some((r) => r.file === row.file)).toBe(true);
  expect(on.images.get(row.file)).toEqual({ src: "/api/admin/slika/i1", width: 1200, height: 800 });
  const off = await overlayFor({ enabled: true, cookie: undefined, actor: { id: "d", role: "EDITOR" } }, deps);
  expect([off.files.size, off.images.size]).toEqual([0, 0]);
});

test("a page that embeds its own draft picture passes the check; one that embeds a missing picture does not", () => {
  const page = (body: string) => ({ type: "tema", collection: "zivot", slug: "skola", title: "Школа", order: 1, summary: "s", sources: ["x"], bodyMd: `${body}\n\n[[letopis:1455-defter|1455]]`, bodyHtml: "", file: "s.md" });
  const point = { type: "tacka", collection: "letopis", slug: "1455-defter", title: "Дефтер", year: 1455, yearLabel: "1455", order: 1, onHome: true, summary: "s", sources: ["x"], bodyMd: "[[zivot:skola|ш]]", bodyHtml: "", file: "l.md" };
  const site = (body: string) => assembleSite({ families: [], people: [] }, [page(body), point] as never, { linkPeople: false });
  const ok = checkSite(site("![[admin/kuca-abc123.webp]]"), { photosDir: "public/photos", extraPhotos: new Set([row.file]) });
  expect(ok.errors).toEqual([]);
  const bad = checkSite(site("![[admin/nema-000000.webp]]"), { photosDir: "public/photos", extraPhotos: new Set([row.file]) });
  expect(bad.errors.join("\n")).toContain("admin/nema-000000.webp");
});

test("Figure does not send a draft picture through the image optimizer", () => {
  const html = renderToString(Figure({ photo: { file: row.file, caption: "к", source: "и", author: "", skip: false, src: "/api/admin/slika/i1", width: 1200, height: 800, unoptimized: true } }));
  expect(html).toContain('src="/api/admin/slika/i1"');
  expect(html).not.toContain("/_next/image");
});
