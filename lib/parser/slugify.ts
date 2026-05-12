// Cyrillic → safe URL slug. Maps Serbian Cyrillic to Latin equivalents
// keeping disambiguating suffixes intact. "Крстић-Стојан-Главни" → "Krstic-Stojan-Glavni"

const CHAR_MAP: Record<string, string> = {
  // Cyrillic lowercase
  а: "a", б: "b", в: "v", г: "g", д: "d", ђ: "dj", е: "e", ж: "z",
  з: "z", и: "i", ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n",
  њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ћ: "c", у: "u",
  ф: "f", х: "h", ц: "c", ч: "c", џ: "dz", ш: "s",
  // Cyrillic uppercase
  А: "a", Б: "b", В: "v", Г: "g", Д: "d", Ђ: "dj", Е: "e", Ж: "z",
  З: "z", И: "i", Ј: "j", К: "k", Л: "l", Љ: "lj", М: "m", Н: "n",
  Њ: "nj", О: "o", П: "p", Р: "r", С: "s", Т: "t", Ћ: "c", У: "u",
  Ф: "f", Х: "h", Ц: "c", Ч: "c", Џ: "dz", Ш: "s",
  // Latin Serbian diacritics
  š: "s", č: "c", ć: "c", ž: "z", đ: "dj",
  Š: "s", Č: "c", Ć: "c", Ž: "z", Đ: "dj",
};

export function slugify(input: string): string {
  return input
    .normalize("NFC")
    .split("")
    .map((c) => CHAR_MAP[c] ?? c)
    .join("")
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
