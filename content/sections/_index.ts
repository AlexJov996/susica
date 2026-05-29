// content/sections/_index.ts
import type { Block } from "./types";

export const indexHero = {
  alt: "Поглед на село Сушицу у долини код Грачанице",
  imagePrompt: "TODO-phase2",
  motionPrompt: "TODO-phase2",
};

export const indexIntro: Block[] = [
  {
    kind: "paragraph",
    text:
      `Монографија „Сушица код Грачанице“ Крсте Г. Крстића (Београд, 1998) ` +
      "овде је представљена део по део — од општих одлика краја до родова његових становника.",
  },
];
