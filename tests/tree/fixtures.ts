import type { House, HousePerson } from "@/lib/tree/types";

export const person = (p: Partial<HousePerson> & { id: string; name: string }): HousePerson => ({
  slug: p.name.toLowerCase(), nickname: null, spouseName: null, spouseBirth: null, spouseDeath: null, notes: null, birthYear: null, deathYear: null, parentId: null,
  generation: 0, siblingOrder: 0, isCasualty: false, casualtyNote: null, ...p,
});

export const house = (people: HousePerson[], over: Partial<House> = {}): House => ({
  slug: "h", surname: "Андрејевић", branch: null, clan: "RAJKOVCANI", founderName: null, description: null, records: null, treeNumber: null, pdfPages: null, people, ...over,
});
