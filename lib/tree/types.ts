/** One node of a house tree as the page and the canvas engine see it. */
export interface TreeNode {
  id: string;
  name: string;
  years?: string;
  spouse?: string;
  /** Person page; missing on the house root. */
  href?: string;
  /** Only on the synthetic root that holds a house with several founders. */
  house?: true;
  children: TreeNode[];
}

export interface HousePerson {
  id: string;
  slug: string;
  name: string;
  nickname: string | null;
  spouseName: string | null;
  spouseBirth: number | null;
  spouseDeath: number | null;
  birthYear: number | null;
  deathYear: number | null;
  parentId: string | null;
  generation: number;
  siblingOrder: number;
  isCasualty: boolean;
  casualtyNote: string | null;
  /** what the book says besides the dates: profession, where married or moved */
  notes: string | null;
}

export interface House {
  slug: string;
  surname: string;
  branch: string | null;
  clan: string;
  founderName: string | null;
  description: string | null;
  /** Милић 2024 records of this house (lib/tree/records.ts), null when the book has none. */
  records: string | null;
  treeNumber: number | null;
  pdfPages: string | null;
  people: HousePerson[];
}
