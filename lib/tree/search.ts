const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ђ: "dj", е: "e", ж: "z", з: "z", и: "i", ј: "j", к: "k", л: "l", љ: "lj",
  м: "m", н: "n", њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ћ: "c", у: "u", ф: "f", х: "h", ц: "c", ч: "c",
  џ: "dz", ш: "s", š: "s", č: "c", ć: "c", ž: "z", đ: "dj",
};

/**
 * A name in one plain form for both scripts: Cyrillic and Latin, with or without diacritics, fold to the
 * same letters ("Срђан", "Srđan", "Srdjan" and "Srdan" all become "srdan").
 */
export function foldName(s: string): string {
  return s
    .normalize("NFC")
    .toLocaleLowerCase("sr")
    .replace(/./gu, (c) => CYR[c] ?? c)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/dj/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Whether a query starts the name or one of its words, in either script. */
export function nameMatches(name: string, query: string): boolean {
  const q = foldName(query);
  if (!q) return false;
  const n = foldName(name);
  return n.startsWith(q) || n.includes(` ${q}`);
}
