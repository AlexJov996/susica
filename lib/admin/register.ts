/**
 * The photo register (wiki/photos.md) as rows: one table line per picture, `file | caption | source | author | skip`.
 * A bar inside a value is written `\|`. Lines that are not touched keep their bytes.
 */
export type Row = { file: string; caption: string; source: string; author: string; skip: boolean };

const cellsOf = (line: string) => line.slice(1, line.endsWith("|") ? -1 : undefined).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
const esc = (v: string) => v.replace(/\|/g, "\\|").replace(/\n/g, " ");
const isRow = (l: string) => l.startsWith("|") && !/^\|\s*-/.test(l) && !/^\|\s*file\s*\|/.test(l);

export function rowLine(r: Row): string {
  return `| ${r.file} | ${esc(r.caption)} | ${esc(r.source)} | ${esc(r.author)} | ${r.skip ? "да" : ""} |`;
}

export function readRows(raw: string): Row[] {
  return raw.split("\n").filter(isRow).map((l) => {
    const [file, caption = "", source = "", author = "", skip = ""] = cellsOf(l);
    return { file, caption, source, author, skip: /^(да|yes|true)$/i.test(skip) };
  });
}

/** The register with rows for pictures it does not have yet, after its last row. */
export function appendRows(raw: string, rows: Row[]): string {
  const have = new Set(readRows(raw).map((r) => r.file));
  const add = rows.filter((r) => !have.has(r.file));
  if (!add.length) return raw;
  const lines = raw.split("\n");
  let last = -1;
  lines.forEach((l, i) => l.startsWith("|") && (last = i));
  lines.splice(last + 1, 0, ...add.map(rowLine));
  return lines.join("\n");
}

/** Pictures the register offers: matching a word of the caption, source or file name; hidden ones never. */
export function searchRows(rows: Row[], q: string, limit = 30): Row[] {
  const needle = q.trim().toLocaleLowerCase("sr");
  return rows.filter((r) => !r.skip && (!needle || `${r.file} ${r.caption} ${r.source} ${r.author}`.toLocaleLowerCase("sr").includes(needle))).slice(0, limit);
}
