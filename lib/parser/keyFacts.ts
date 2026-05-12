// Curated headline facts about Sušica, sourced from wiki/hot.md + concept pages.

export interface KeyFactSeed {
  fact: string;
  year: number | null;
  category: "history" | "demographics" | "war" | "culture" | "geography";
  orderIndex: number;
}

export const KEY_FACTS: KeyFactSeed[] = [
  {
    fact: "Прво помињање Сушице у османском попису",
    year: 1523,
    category: "history",
    orderIndex: 1,
  },
  {
    fact: "Сушица је у саставу Српске Деспотовине",
    year: 1422,
    category: "history",
    orderIndex: 2,
  },
  {
    fact: "Велика сеоба Срба под патријархом Арсенијем III",
    year: 1690,
    category: "history",
    orderIndex: 3,
  },
  {
    fact: "375 становника у послератном попису",
    year: 1948,
    category: "demographics",
    orderIndex: 4,
  },
  {
    fact: "Врхунац — 788 становника",
    year: 1981,
    category: "demographics",
    orderIndex: 5,
  },
  {
    fact: "Драматичан пад на ~414 становника (-47%) услед исељавања Срба",
    year: 1991,
    category: "demographics",
    orderIndex: 6,
  },
  {
    fact: "Отварање Основне школе „Светог Саве”",
    year: 1998,
    category: "culture",
    orderIndex: 7,
  },
  {
    fact: "Два главна клана: Рајковчани (Крстићи) и Марковчани",
    year: null,
    category: "culture",
    orderIndex: 8,
  },
  {
    fact: "Преко 90 документованих породичних лоза",
    year: null,
    category: "culture",
    orderIndex: 9,
  },
  {
    fact: "Документоване жртве Другог светског рата",
    year: 1943,
    category: "war",
    orderIndex: 10,
  },
  {
    fact: "Координате: 43°47' С, 21°17' И, ~560 м н.в.",
    year: null,
    category: "geography",
    orderIndex: 11,
  },
  {
    fact: "Монографија Крсте Г. Крстића објављена",
    year: 1998,
    category: "culture",
    orderIndex: 12,
  },
];
