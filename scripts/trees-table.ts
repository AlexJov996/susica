// The 35 family trees of Krstić's book: tree number → wiki file → house slug → PDF pages the drawing and its
// prose sit on. Slugs are URLs (/loze/<slug>) and must not change. Settled by looking at the pages, 2026-10-29.
import { slugify } from "../lib/parser/slugify";

export interface TreeRow {
  n: number;
  /** wiki/families/<file>.md */
  file: string;
  slug: string;
  pages: number[];
  /** crop grid [cols, rows] per book page; default 2×2 */
  grid?: [number, number];
}

/** Pages scanned in landscape that are upside down; the other landscape scans (75, 80, 83, 85, 89, 91, 99, 101, 104) are upright. */
export const UPSIDE_DOWN = new Set([78, 95, 97]);

const row = (n: number, file: string, pages: number[], grid?: [number, number]): TreeRow => ({ n, file, slug: slugify(file), pages, ...(grid ? { grid } : {}) });

export const TREES: TreeRow[] = [
  row(1, "Крстић", [74, 75, 76]),
  row(2, "Данић-Данић", [76, 77]),
  row(3, "Костић-Ставра", [77]),
  row(4, "Тодоровић-Крсте", [78]),
  row(5, "Јовановић-Живојин", [78, 79]),
  row(6, "Јовановић-Глигорија", [79]),
  row(7, "Филић - Милић-Филић - Милић", [80]),
  row(8, "Васић", [80]),
  row(9, "Андрејевић-Трајка", [81, 82]),
  row(10, "Бранковић, Савић, Спасић, Андрејевић, Стојановић", [82, 83]),
  row(11, "Јосифовић", [82, 83]),
  row(12, "Мицић", [84, 85, 86], [3, 3]),
  row(13, "Јевтић-Јевтић", [86, 87]),
  row(14, "Максимовић-Аксић и Максимовић Стеве", [87, 88]),
  row(15, "Максимовић-Јеврема и Ставре", [88, 89]),
  row(16, "Јовановић и Столић", [90, 91]),
  row(17, "Трајковић-Живић", [92]),
  row(18, "Јовановић-Јовановић", [93, 94]),
  row(19, "Вељић-Младен", [94, 95]),
  row(20, "Андрејевић-Максим", [95]),
  row(21, "Андрејевић-Бранислава, Саве и Благоја", [96]),
  row(22, "Микић-Стеван и Миладин", [97]),
  row(23, "Микић-Агапије и Чедомира", [98]),
  row(24, "Танасковић", [99]),
  row(25, "Перић", [99]),
  row(26, "Милатовић", [100]),
  row(27, "Трајковић-Ивић - Трајковић", [100, 101]),
  row(28, "Стевић-Зафир", [101]),
  row(29, "Стевић-Никола", [101]),
  row(30, "Велић", [102]),
  row(31, "Стојиљковић", [102]),
  row(32, "Симић-Стајко Марко", [103]),
  row(33, "Денић-Денић", [103, 104]),
  row(34, "Краснићи-Краснићи - Алимчевићи", [104]),
  row(35, "Краснићи-Алимчевићи", [105]),
];

/** Trees that have no wiki file yet (none now; Јосифовић and Стојиљковић were written 2026-10-29). */
export const NEW_FILES = new Set<string>();

/**
 * Files in wiki/families/ that are not a tree of the book and leave before the seed:
 * „Андрејевић“ carries treeNumber 11 but tree 11 is Јосифовић (12 people, not 52); „Денић-Милана“ is a split
 * of tree 33; „Породице Рома“ is empty (the book has no Roma tree).
 */
export const NOT_A_TREE = ["Андрејевић", "Денић-Милана", "Породице Рома"];

export const treeByNumber = (n: number) => TREES.find((t) => t.n === n);
