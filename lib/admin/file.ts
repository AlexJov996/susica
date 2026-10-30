import { createHash } from "node:crypto";
import { posix } from "node:path";
import { parse, stringify } from "yaml";
import { writeValues } from "./frontmatter";
import type { Spec } from "./schema";

/** The fields an admin edits in 6a; every other frontmatter key is kept byte for byte. */
export interface Fields {
  title?: string;
  summary?: string;
  sources?: string[];
  /** The page's main picture; null removes it. */
  hero?: string | null;
}

const KEYS = ["title", "summary", "sources", "hero"] as const;

/** Wiki files the admin may edit: narrative pages, the intros, the books page, the registers, and the houses (6d). */
export function EDITABLE(path: string): boolean {
  const p = posix.normalize(path);
  // NFC like the repository's file names: another form would commit a second file instead of changing this one
  if (p !== path || p !== p.normalize("NFC")) return false;
  if (/^wiki\/families\/[^/_][^/]*\.md$/.test(p)) return true;
  if (["wiki/atar/_atar.md", "wiki/crkva/_crkva.md", "wiki/o-knjigama.md", "wiki/photos.md", "wiki/recnik.md"].includes(p)) return true;
  return /^wiki\/(letopis|atar|crkva|zivot|ljudi|dokumenti|spomen|brojevi)\/[^/_][^/]*\.md$/.test(p);
}

/** A file the page editor (text and data) may save: every editable file but the houses, which only the tree editor writes. */
export function pageEditable(path: string): boolean {
  return EDITABLE(path) && !path.startsWith("wiki/families/");
}

/** Git's blob id of a text (what `git hash-object` prints): the sha GitHub reports for a file. */
export function blobSha(text: string | Buffer): string {
  const bytes = typeof text === "string" ? Buffer.from(text, "utf-8") : text;
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

interface Parts {
  front: string[]; // frontmatter lines between the two ---
  head: string; // "---\n" … "---\n"
  lead: string; // whitespace before the body
  body: string; // the body, trimmed
  trail: string; // whitespace after the body
}

function parts(raw: string): Parts {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(raw);
  if (!m) throw new Error("the file has no frontmatter");
  const rest = raw.slice(m[0].length);
  const body = rest.trim();
  const lead = body ? rest.slice(0, rest.indexOf(body)) : rest;
  return { front: m[1].split("\n"), head: m[0], lead, body, trail: body ? rest.slice(lead.length + body.length) : "" };
}

export function splitFile(raw: string): { fields: Fields; body: string } {
  const { front, body } = parts(raw);
  const data = (parse(front.join("\n")) ?? {}) as Record<string, unknown>;
  const fields: Fields = {};
  if (typeof data.title === "string") fields.title = data.title;
  if (typeof data.summary === "string") fields.summary = data.summary;
  if (Array.isArray(data.sources)) fields.sources = data.sources.map(String);
  if (typeof data.hero === "string") fields.hero = data.hero;
  return { fields, body };
}

/** The line range a top-level key occupies: its line and every indented or list line under it. */
function range(front: string[], key: string): [number, number] | null {
  const i = front.findIndex((l) => l.startsWith(`${key}:`));
  if (i < 0) return null;
  let j = i + 1;
  while (j < front.length && /^(\s|- )/.test(front[j])) j++;
  return [i, j];
}

function put(front: string[], key: string, value: unknown): string[] {
  if (value === null) {
    const r = range(front, key);
    return r ? [...front.slice(0, r[0]), ...front.slice(r[1])] : front;
  }
  // YAML 1.1 quoting, as the site's reader (js-yaml) understands it
  const lines = stringify({ [key]: value }, { lineWidth: 0, version: "1.1" }).trimEnd().split("\n");
  const r = range(front, key);
  if (!r) return [...front, ...lines];
  return [...front.slice(0, r[0]), ...lines, ...front.slice(r[1])];
}

/**
 * The file with the admin's edit: changed fields replace their own lines only, the body sits between the
 * file's original blank lines, and `updated` takes `today` when the file has that key (on publish).
 */
export function joinFile(raw: string, edit: { fields: Fields; body: string; values?: Record<string, unknown>; specs?: Spec[] }, today?: string): string {
  // the type's own data first (phase 6c), then title, summary, sources and hero on top of it
  if (edit.values && edit.specs) raw = writeValues(raw, edit.specs, edit.values);
  const p = parts(raw);
  const before = splitFile(raw).fields;
  let front = p.front;
  for (const k of KEYS) {
    const v = edit.fields[k];
    if (v === undefined || JSON.stringify(v) === JSON.stringify(before[k] ?? null)) continue;
    front = put(front, k, v);
  }
  // a bare date, as every wiki file writes it (quoting it would turn the field into text)
  if (today && range(front, "updated")) {
    const r = range(front, "updated")!;
    front = [...front.slice(0, r[0]), `updated: ${today}`, ...front.slice(r[1])];
  }
  const head = front === p.front ? p.head : `---\n${front.join("\n")}\n---\n`;
  return head + p.lead + edit.body + p.trail;
}
