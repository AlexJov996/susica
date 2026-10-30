import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { slugify } from "@/lib/parser/slugify";
import { blobSha, EDITABLE, splitFile } from "./file";
import { lockedFor, type Actor } from "./rules";

export type EditableFile = { path: string; section: string; title: string };

const SECTIONS: [string, string][] = [["letopis", "Летопис"], ["atar", "Атар"], ["crkva", "Црква"], ["zivot", "Живот"], ["ljudi", "Људи"], ["spomen", "Спомен"], ["brojevi", "Бројеви"], ["dokumenti", "Документи"]];
const INTRO: Record<string, string> = { "wiki/atar/_atar.md": "Атар — увод", "wiki/crkva/_crkva.md": "Црква — увод" };
// how long an approved change may wait for its deploy before the list stops saying „Објављује се“
const PUBLISHING_MS = 30 * 60_000;

/** Every file an admin may edit, as deployed (the disk, never a draft), in the site's order of sections. */
export async function editableFiles(root = process.cwd()): Promise<EditableFile[]> {
  const out: EditableFile[] = [];
  for (const [dir, section] of SECTIONS) {
    const names = (await readdir(join(root, "wiki", dir))).filter((n) => n.endsWith(".md")).sort();
    // the intro first, then the pages
    for (const n of [...names.filter((x) => x.startsWith("_")), ...names.filter((x) => !x.startsWith("_"))]) {
      const path = `wiki/${dir}/${n}`;
      if (!EDITABLE(path)) continue;
      const { fields } = splitFile(await readFile(join(root, path), "utf-8"));
      out.push({ path, section, title: INTRO[path] ?? fields.title ?? n });
    }
  }
  out.push({ path: "wiki/recnik.md", section: "Речник", title: "Речник" });
  const books = "wiki/o-knjigama.md";
  out.push({ path: books, section: "О књигама", title: splitFile(await readFile(join(root, books), "utf-8")).fields.title ?? "О књигама" });
  // the houses (6d): edited on „Стабла“
  const houses = (await readdir(join(root, "wiki", "families"))).filter((n) => n.endsWith(".md") && EDITABLE(`wiki/families/${n}`)).sort((a, b) => a.localeCompare(b, "sr"));
  for (const n of houses) {
    const path = `wiki/families/${n}`;
    out.push({ path, section: "Стабла", title: splitFile(await readFile(join(root, path), "utf-8")).fields.title ?? n.replace(/\.md$/, "") });
  }
  return out;
}

type OpenDraft = { id: string; authorId: string; author: { name: string }; status: string; updatedAt: Date };
export type Row = EditableFile & { state: "pub" | "draft" | "wait" | "ret" | "publishing"; label: string; locked: string | null; draft?: OpenDraft };

/** Each file's state for this actor: published, publishing, a draft (whose), waiting, or returned. */
export function listRows(files: EditableFile[], open: Map<string, OpenDraft>, published: Map<string, { content: string; decidedAt: Date | null }>, actor: Actor, disk: (path: string) => string): Row[] {
  return files.map((f) => {
    const d = open.get(f.path);
    if (d) {
      const locked = lockedFor(actor, { authorId: d.authorId, authorName: d.author.name, status: d.status });
      if (d.status === "WAITING") return { ...f, state: "wait", label: "Чека одобрење", locked, draft: d };
      if (d.status === "RETURNED") return { ...f, state: "ret", label: "Враћено", locked, draft: d };
      return { ...f, state: "draft", label: "Нацрт", locked, draft: d };
    }
    const p = published.get(f.path);
    if (p && p.decidedAt && Date.now() - p.decidedAt.getTime() < PUBLISHING_MS && blobSha(p.content) !== blobSha(disk(f.path))) {
      return { ...f, state: "publishing", label: "Објављује се", locked: "Измена је одобрена; сајт се објављује (2–3 минута)." };
    }
    return { ...f, state: "pub", label: "Објављено", locked: null };
  });
}

/** Where a wiki file shows on the site: its page, or the section an intro opens. */
export function hrefForPath(path: string, text: string): string {
  if (path === "wiki/o-knjigama.md") return "/o-knjigama";
  if (path === "wiki/photos.md") return "/galerija";
  if (path === "wiki/recnik.md") return "/recnik";
  const house = /^wiki\/families\/([^/]+)\.md$/.exec(path);
  if (house) return `/loze/${slugify(house[1])}`;
  const m = /^wiki\/([a-z]+)\/(_?)/.exec(path);
  if (!m) return "/";
  if (m[2]) return `/${m[1]}`;
  const front = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "";
  const slug = (parse(front) as { slug?: string } | null)?.slug;
  if (!slug) return `/${m[1]}`;
  // a memorial group or a table is a section of its page, not a page of its own
  return m[1] === "spomen" || m[1] === "brojevi" ? `/${m[1]}#${slug}` : `/${m[1]}/${slug}`;
}
