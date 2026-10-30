import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { toDoc, toMarkdown, type DocNode } from "@/lib/admin/doc";
import { splitFile } from "@/lib/admin/file";

const COLLECTIONS = ["letopis", "atar", "crkva", "zivot", "ljudi", "dokumenti"];
const files = [
  ...COLLECTIONS.flatMap((c) => readdirSync(join("wiki", c)).filter((f) => f.endsWith(".md")).map((f) => `wiki/${c}/${f}`)),
  "wiki/o-knjigama.md",
];

test("every editable wiki body survives toDoc → toMarkdown unchanged", () => {
  const broken: string[] = [];
  for (const f of files) {
    const { body } = splitFile(readFileSync(f, "utf-8"));
    const back = toMarkdown(toDoc(body));
    if (back !== body) {
      const a = body.split("\n");
      const b = back.split("\n");
      const i = a.findIndex((l, n) => l !== b[n]);
      broken.push(`${f}:${i + 1}\n  био: ${a[i]?.slice(0, 120)}\n  је:  ${b[i]?.slice(0, 120)}`);
    }
  }
  expect(files.length).toBeGreaterThan(100);
  expect(broken).toEqual([]);
});

const first = (doc: DocNode) => doc.content![0];

test("a quote keeps its source", () => {
  const q = first(toDoc("> Текст. <cite>Јевтић, 2020</cite>"));
  expect(q.type).toBe("blockquote");
  expect(q.attrs).toMatchObject({ cite: "Јевтић, 2020" });
  expect(JSON.stringify(q)).not.toContain("<cite>");
});

test("a link to a house keeps its label, and a plain [[!…]] stays plain", () => {
  const p = first(toDoc("Кућа [[kuca/krstic|Крстићи]] и [[!Грачаница]]."));
  const linked = p.content!.find((n) => n.text === "Крстићи")!;
  expect(linked.marks).toEqual([{ type: "wikilink", attrs: { target: "kuca/krstic", bare: false } }]);
  expect(toMarkdown(toDoc("Кућа [[kuca/krstic|Крстићи]] и [[!Грачаница]]."))).toBe("Кућа [[kuca/krstic|Крстићи]] и [[!Грачаница]].");
});

test("a photo on its own line is a picture block", () => {
  expect(first(toDoc("![[jevtic/1-08.webp]]"))).toEqual({ type: "photo", attrs: { file: "jevtic/1-08.webp" } });
});

test("bold around a link closes once", () => {
  expect(toMarkdown(toDoc("**поп [[letopis:a|Радица]] трећи**"))).toBe("**поп [[letopis:a|Радица]] трећи**");
});

test("text typed in the editor becomes the wiki dialect", () => {
  const doc: DocNode = {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Школа" }] },
      { type: "paragraph", content: [{ type: "text", text: "Учитељ " }, { type: "text", text: "Рајко", marks: [{ type: "bold" }] }, { type: "text", text: " је дошао." }] },
      { type: "blockquote", attrs: { cite: "Крстић 1998" }, content: [{ type: "paragraph", content: [{ type: "text", text: "Цитат." }] }] },
    ],
  };
  expect(toMarkdown(doc)).toBe("## Школа\n\nУчитељ **Рајко** је дошао.\n\n> Цитат. <cite>Крстић 1998</cite>");
});
