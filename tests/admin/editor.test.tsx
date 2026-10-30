// @vitest-environment happy-dom
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Editor } from "@tiptap/core";
import { expect, test } from "vitest";
import { toDoc, toMarkdown, type DocNode } from "@/lib/admin/doc";
import { splitFile } from "@/lib/admin/file";
import { wikiExtensions } from "@/components/admin/editor/extensions";

const COLLECTIONS = ["letopis", "atar", "crkva", "zivot", "ljudi", "dokumenti"];
const files = [...COLLECTIONS.flatMap((c) => readdirSync(join("wiki", c)).filter((f) => f.endsWith(".md")).map((f) => `wiki/${c}/${f}`)), "wiki/o-knjigama.md"];

const through = (body: string) => {
  const editor = new Editor({ extensions: wikiExtensions(), content: toDoc(body) });
  const back = toMarkdown(editor.getJSON() as DocNode);
  editor.destroy();
  return back;
};

test("the editor shows a document and gives back the same document when nothing is typed", () => {
  const broken = files.filter((f) => {
    const { body } = splitFile(readFileSync(f, "utf-8"));
    return through(body) !== body;
  });
  expect(broken).toEqual([]);
});

test("text pasted from Word keeps bold, italic and paragraphs and drops the rest", () => {
  const editor = new Editor({ extensions: wikiExtensions(), content: "" });
  editor.commands.setContent(
    `<p class="MsoNormal" style="font-family:Calibri"><b>Сушица</b> је <i>село</i> <span style="color:red">код</span> Грачанице.</p><p><u>Други</u> пасус.</p><table><tr><td>x</td></tr></table>`,
  );
  const md = toMarkdown(editor.getJSON() as DocNode);
  editor.destroy();
  expect(md.split("\n\n").slice(0, 2)).toEqual(["**Сушица** је *село* код Грачанице.", "Други пасус."]);
});

test("a link picked in the editor is written as a wikilink", () => {
  const editor = new Editor({ extensions: wikiExtensions(), content: toDoc("Цркву је подигао кнез.") });
  editor.chain().setTextSelection({ from: 1, to: 6 }).setMark("wikilink", { target: "crkva:4-osveceni-temelji", bare: false }).run();
  expect(toMarkdown(editor.getJSON() as DocNode)).toBe("[[crkva:4-osveceni-temelji|Цркву]] је подигао кнез.");
  editor.destroy();
});

test("link search finds pages, houses and people by name, with the target the wiki writes", async () => {
  const { linkChoices } = await import("@/lib/admin/links");
  const { assembleSite } = await import("@/lib/links/site");
  const page = { type: "tema", collection: "zivot", slug: "skola", title: "Школа", order: 1, summary: "s", sources: ["x"], bodyMd: "", bodyHtml: "", file: "s.md" };
  const site = assembleSite(
    { families: [{ slug: "krstic", surname: "Крстић", branch: null }], people: [{ slug: "krsta-1928", name: "Крста", familySlug: "krstic", birthYear: 1928 }] },
    [page as never],
    { linkPeople: true },
  );
  expect(linkChoices(site, "шко").map((c) => c.target)).toEqual(["zivot:skola"]);
  expect(linkChoices(site, "крст").map((c) => c.target)).toEqual(expect.arrayContaining(["family:krstic", "krstic/krsta-1928"]));
  expect(linkChoices(site, "к")).toEqual([]);
  // a person is named in full, with the year and the house, so two people of one name can be told apart
  expect(linkChoices(site, "крста").find((c) => c.target === "krstic/krsta-1928")?.label).toBe("Крста Крстић, 1928. · кућа Крстић");
});

test("a picked picture is written as its own line ![[admin/x.webp]]", async () => {
  const { insertPhoto } = await import("@/components/admin/editor/extensions");
  const editor = new Editor({ extensions: wikiExtensions(), content: toDoc("Први пасус.\n\nДруги пасус.") });
  editor.commands.setTextSelection(3);
  insertPhoto(editor, "admin/kuca-abc123.webp");
  expect(toMarkdown(editor.getJSON() as DocNode)).toBe("Први пасус.\n\n![[admin/kuca-abc123.webp]]\n\nДруги пасус.");
  editor.destroy();
});

test("the picture search finds a register photo by a word of its caption", async () => {
  const { searchRows } = await import("@/lib/admin/register");
  const rows = [
    { file: "jevtic/1-01.webp", caption: "Поглед на Сушицу са Велетина", source: "Јевтић 2020", author: "", skip: false },
    { file: "jevtic/1-02.webp", caption: "", source: "Јевтић 2020", author: "", skip: false },
    { file: "jevtic/3-27.webp", caption: "Црква Светог Димитрија", source: "Јевтић 2020", author: "", skip: true },
  ];
  expect(searchRows(rows, "велетин").map((r) => r.file)).toEqual(["jevtic/1-01.webp"]);
  expect(searchRows(rows, "1-02").map((r) => r.file)).toEqual(["jevtic/1-02.webp"]);
  // a picture the register hides is not offered
  expect(searchRows(rows, "црква")).toEqual([]);
  expect(searchRows(rows, "").length).toBe(2);
});

test("a picture uploaded after the editor started shows with its private address and caption", async () => {
  const { insertPhoto } = await import("@/components/admin/editor/extensions");
  const captions: Record<string, string> = {};
  const srcs: Record<string, string> = {};
  const editor = new Editor({ extensions: wikiExtensions({ captions, srcs }), content: toDoc("Пасус.") });
  captions["admin/x-abc123.webp"] = "Каменолом";
  srcs["admin/x-abc123.webp"] = "/api/admin/slika/i1";
  insertPhoto(editor, "admin/x-abc123.webp");
  const html = editor.getHTML();
  expect(html).toContain('src="/api/admin/slika/i1"');
  expect(html).toContain("Каменолом");
  editor.destroy();
});
