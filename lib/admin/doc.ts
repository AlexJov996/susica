/**
 * The wiki's Markdown dialect as an editor document (ProseMirror JSON, the shape Tiptap reads) and back.
 * The rule is exactness: a body read and written without edits comes back byte for byte (tests/admin/roundtrip).
 * Only what the wiki uses is modelled: headings, paragraphs, quotes with <cite>, lists, GFM tables, photo
 * embeds, bold, italic, code, wikilinks and Markdown links. Anything else stays as literal text.
 * Text typed in the editor is escaped on the way out (`\*`, `\<`, `\#`…), so it never turns into markup or
 * HTML on the site; the parser reads those escapes back.
 */

export type Mark = { type: string; attrs?: Record<string, unknown> };
export type DocNode = { type: string; attrs?: Record<string, unknown>; content?: DocNode[]; text?: string; marks?: Mark[] };

const CITE = /^(.*?)( ?)<cite>(.*)<\/cite>$/;
const PHOTO = /^!\[\[([^\]|]+)\]\]$/;

// characters a typed text escapes: Markdown and HTML would read them as markup
const ESCAPED = "\\`*_[]<|#>-+.";
const isBlockStart = (l: string) => /^(#{1,6} |>|\||[-*] |\d+\. )/.test(l);

// ── Markdown → document ─────────────────────────────────────────────────────

export function toDoc(md: string): DocNode {
  return { type: "doc", content: blocks(md.split("\n")) };
}

function blocks(lines: string[]): DocNode[] {
  const out: DocNode[] = [];
  let i = 0;
  const take = (test: (l: string) => boolean) => {
    const start = i;
    while (i < lines.length && test(lines[i])) i++;
    return lines.slice(start, i);
  };
  while (i < lines.length) {
    const l = lines[i];
    if (l === "") {
      i++;
      continue;
    }
    const h = /^(#{1,6}) (.*)$/.exec(l);
    if (h) {
      out.push({ type: "heading", attrs: { level: h[1].length }, content: inline(h[2]) });
      i++;
    } else if (l.startsWith(">")) {
      out.push(quote(take((x) => x.startsWith(">")).map((x) => x.replace(/^> ?/, ""))));
    } else if (l.startsWith("|")) {
      out.push(table(take((x) => x.startsWith("|"))));
    } else if (/^[-*] /.test(l)) {
      const lines_ = take((x) => /^[-*] /.test(x) || /^ {2,}\S/.test(x));
      out.push({ type: "bulletList", attrs: { marker: l[0] }, content: items(lines_, /^[-*] /) });
    } else if (/^\d+\. /.test(l)) {
      const lines_ = take((x) => /^\d+\. /.test(x) || /^ {2,}\S/.test(x));
      out.push({ type: "orderedList", attrs: { start: Number(/^\d+/.exec(l)![0]) }, content: items(lines_, /^\d+\. /) });
    } else {
      const para = [l, ...((i++, take((x) => x !== "" && !isBlockStart(x))))];
      const photo = para.length === 1 ? PHOTO.exec(para[0]) : null;
      out.push(photo ? { type: "photo", attrs: { file: photo[1] } } : paragraph(para));
    }
  }
  return out;
}

function paragraph(lines: string[]): DocNode {
  const content = lines.flatMap((l, n) => [...(n ? [{ type: "hardBreak" }] : []), ...inline(l)]);
  return content.length ? { type: "paragraph", content } : { type: "paragraph" };
}

/** List lines → items: a marker line starts an item, indented lines under it are its nested blocks. */
function items(lines: string[], marker: RegExp): DocNode[] {
  const out: { text: string; more: string[] }[] = [];
  for (const l of lines) {
    if (marker.test(l)) out.push({ text: l.replace(marker, ""), more: [] });
    else out[out.length - 1]?.more.push(l.replace(/^ {2,3}/, ""));
  }
  return out.map((it) => ({ type: "listItem", content: [paragraph([it.text]), ...blocks(it.more)] }));
}

function quote(lines: string[]): DocNode {
  let cite: string | null = null;
  let citeLine = false;
  const last = lines.length - 1;
  const m = CITE.exec(lines[last]);
  if (m) {
    cite = m[3].replace(/&lt;/g, "<").replace(/&amp;/g, "&");
    if (m[1] === "" && m[2] === "") {
      citeLine = true;
      lines = lines.slice(0, last);
      if (lines[lines.length - 1] === "") lines = lines.slice(0, -1);
    } else lines = [...lines.slice(0, last), m[1]];
  }
  return { type: "blockquote", attrs: { cite, citeLine }, content: blocks(lines) };
}

const cells = (row: string) => row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

function table(lines: string[]): DocNode {
  const [header, align, ...rows] = lines;
  const row = (line: string, type: string): DocNode => ({ type: "tableRow", content: cells(line).map((c) => ({ type, content: [paragraph([c])] })) });
  return { type: "table", attrs: { align: align ?? "" }, content: [row(header, "tableHeader"), ...rows.map((r) => row(r, "tableCell"))] };
}

/** Inline Markdown → text nodes with marks. Unknown syntax stays as text. */
function inline(s: string, marks: Mark[] = []): DocNode[] {
  const out: DocNode[] = [];
  let buf = "";
  const text = (t: string, m: Mark[]) => {
    if (!t) return;
    const prev = out[out.length - 1];
    if (prev && prev.type === "text" && JSON.stringify(prev.marks ?? []) === JSON.stringify(m)) prev.text += t;
    else out.push(m.length ? { type: "text", text: t, marks: m } : { type: "text", text: t });
  };
  const flush = () => {
    text(buf, marks);
    buf = "";
  };
  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    let m: RegExpExecArray | null;
    if (rest[0] === "\\" && ESCAPED.includes(rest[1] ?? "")) {
      buf += rest[1];
      i += 2;
      continue;
    } else if ((m = /^`([^`]+)`/.exec(rest))) {
      flush();
      text(m[1], [...marks, { type: "code" }]);
    } else if ((m = /^\*\*(.+?)\*\*/.exec(rest))) {
      flush();
      for (const n of inline(m[1], [...marks, { type: "bold" }])) n.type === "text" ? text(n.text!, n.marks ?? []) : out.push(n);
    } else if ((m = /^\*([^*\s][^*]*?)\*/.exec(rest))) {
      flush();
      for (const n of inline(m[1], [...marks, { type: "italic" }])) n.type === "text" ? text(n.text!, n.marks ?? []) : out.push(n);
    } else if (rest.startsWith("[[") && (m = /^\[\[([^\]]+)\]\]/.exec(rest))) {
      flush();
      const inner = m[1];
      const bar = inner.indexOf("|");
      if (inner.startsWith("!")) text(inner.slice(1), [...marks, { type: "wikilink", attrs: { target: "!", bare: false } }]);
      else if (bar < 0) text(inner, [...marks, { type: "wikilink", attrs: { target: inner, bare: true } }]);
      else text(inner.slice(bar + 1), [...marks, { type: "wikilink", attrs: { target: inner.slice(0, bar), bare: false } }]);
    } else if (rest.startsWith("[") && (m = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(rest))) {
      flush();
      text(m[1], [...marks, { type: "link", attrs: { href: m[2] } }]);
    } else {
      buf += s[i];
      i++;
      continue;
    }
    i += m[0].length;
  }
  flush();
  return out;
}

// ── document → Markdown ─────────────────────────────────────────────────────

export function toMarkdown(doc: DocNode): string {
  return (doc.content ?? []).map(block).join("\n\n");
}

function block(n: DocNode): string {
  switch (n.type) {
    case "heading":
      return `${"#".repeat(Number(n.attrs?.level ?? 2))} ${inlineMd(n.content ?? [])}`;
    case "paragraph":
      // a typed line that starts like a heading, quote or list stays text
      return inlineMd(n.content ?? []).replace(/^(#{1,6} |>|[-+*] )/gm, "\\$1").replace(/^(\d+)\. /gm, "$1\\. ");
    case "photo":
      return `![[${n.attrs?.file}]]`;
    case "blockquote": {
      const inner = (n.content ?? []).map(block).join("\n\n");
      const cite = n.attrs?.cite as string | null | undefined;
      const safe = cite && cite.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const body = safe ? (n.attrs?.citeLine ? `${inner}\n\n<cite>${safe}</cite>` : `${inner} <cite>${safe}</cite>`) : inner;
      return body.split("\n").map((l) => (l ? `> ${l}` : ">")).join("\n");
    }
    case "bulletList":
      return (n.content ?? []).map((li) => `${n.attrs?.marker ?? "-"} ${listItem(li)}`).join("\n");
    case "orderedList": {
      const start = Number(n.attrs?.start ?? 1);
      return (n.content ?? []).map((li, k) => `${start + k}. ${listItem(li, " ".repeat(`${start + k}. `.length))}`).join("\n");
    }
    case "table": {
      // an empty cell is one space wide: "| | |"; a line break inside a cell is a space (a row is one line)
      const cell = (c: DocNode) => (c.content ?? []).map(block).join(" ").replace(/\n/g, " ");
      const rows = (n.content ?? []).map((r) => `|${(r.content ?? []).map((c) => (cell(c) ? ` ${cell(c)} ` : " ")).join("|")}|`);
      const width = n.content?.[0]?.content?.length ?? 1;
      const align = (n.attrs?.align as string) || `|${"---|".repeat(width)}`;
      return [rows[0], align, ...rows.slice(1)].join("\n");
    }
    default:
      return inlineMd(n.content ?? []);
  }
}

/** An item's first paragraph on the marker line; nested lists and further blocks indented under it. */
function listItem(li: DocNode, indent = "  "): string {
  const [first, ...rest] = li.content ?? [];
  const head = first ? block(first).replace(/\n/g, " ") : "";
  return [head, ...rest.map((b) => block(b).replace(/^/gm, indent))].join("\n");
}

const ORDER = ["bold", "italic", "link", "wikilink", "code"];
const escapeText = (t: string) => t.replace(/[\\`*_[\]<|]/g, "\\$&");
const SAFE_HREF = /^(https?:\/\/|\/(?!\/)|#|mailto:)/i;
const markAt = (n: DocNode, type: string) => n.marks?.find((m) => m.type === type);
const sameMark = (a?: Mark, b?: Mark) => !!a && !!b && JSON.stringify(a.attrs ?? {}) === JSON.stringify(b.attrs ?? {});

/** Inline nodes → Markdown, opening each mark once over the run of nodes that share it (bold outermost). */
function inlineMd(nodes: DocNode[], level = 0): string {
  if (level === ORDER.length) return nodes.map((n) => (n.type === "hardBreak" ? "\n" : markAt(n, "code") ? (n.text ?? "") : escapeText(n.text ?? ""))).join("");
  const type = ORDER[level];
  let out = "";
  let i = 0;
  while (i < nodes.length) {
    const m = markAt(nodes[i], type);
    let j = i + 1;
    if (m) while (j < nodes.length && sameMark(markAt(nodes[j], type), m)) j++;
    else while (j < nodes.length && !markAt(nodes[j], type)) j++;
    const inner = inlineMd(nodes.slice(i, j), level + 1);
    out += m ? wrap(m, inner) : inner;
    i = j;
  }
  return out;
}

function wrap(m: Mark, inner: string): string {
  switch (m.type) {
    case "bold":
      return `**${inner}**`;
    case "italic":
      return `*${inner}*`;
    case "link":
      // a script or other odd address is dropped: the words stay, the link does not
      return SAFE_HREF.test(String(m.attrs?.href ?? "")) ? `[${inner}](${m.attrs?.href})` : inner;
    case "code":
      return `\`${inner}\``;
    case "wikilink": {
      const target = String(m.attrs?.target ?? "");
      if (target === "!") return `[[!${inner}]]`;
      return m.attrs?.bare ? `[[${inner}]]` : `[[${target}|${inner}]]`;
    }
    default:
      return inner;
  }
}
