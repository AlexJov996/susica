// pnpm tree:preview 16 → pdf-extract/trees/16/preview.html (the house's wiki file as a nested list, no database)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseFamilyMarkdown } from "../lib/parser/parseFamily";
import { previewFamily } from "../lib/parser/previewFamily";
import { treeByNumber } from "./trees-table";

const t = treeByNumber(Number(process.argv[2]));
if (!t) {
  console.error("usage: pnpm tree:preview <n>");
  process.exit(1);
}
const file = join(process.cwd(), "wiki", "families", `${t.file}.md`);
const html = previewFamily(parseFamilyMarkdown(`${t.file}.md`, readFileSync(file, "utf-8")));
const dir = join(process.cwd(), "pdf-extract", "trees", String(t.n));
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "preview.html"), html);
console.log(join(dir, "preview.html"));
