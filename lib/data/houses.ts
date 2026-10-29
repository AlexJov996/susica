import { cache } from "react";
import { prisma } from "@/lib/db";
import type { House } from "@/lib/tree/types";
import { loadPeopleIndex } from "./people";

/** Every house with its people; person slugs come from the people index so pages and links always agree. */
export const loadHouses = cache(async (): Promise<House[]> => {
  const [index, families] = await Promise.all([
    loadPeopleIndex(),
    prisma.family.findMany({
      orderBy: { orderIndex: "asc" },
      select: {
        slug: true, surname: true, branch: true, clan: true, founderName: true, description: true, treeNumber: true, pdfPages: true,
        people: {
          orderBy: [{ generation: "asc" }, { siblingOrder: "asc" }, { name: "asc" }],
          select: {
            id: true, name: true, nickname: true, spouseName: true, spouseBirth: true, spouseDeath: true, birthYear: true, deathYear: true, parentId: true,
            generation: true, siblingOrder: true, isCasualty: true, casualtyNote: true, notes: true,
          },
        },
      },
    }),
  ]);
  const slugOf = new Map(index.people.map((p) => [p.id, p.slug]));
  return families.map((f) => ({ ...f, people: f.people.map((p) => ({ ...p, slug: slugOf.get(p.id)! })) }));
});

export const loadHouse = cache(async (slug: string): Promise<House | null> => (await loadHouses()).find((h) => h.slug === slug) ?? null);
