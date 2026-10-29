import type { Licnost } from "./types";

/** „1874–1960“, „1874–“, „–1960“ or nothing, from what the book gives. */
export const lifeYears = (l: Pick<Licnost, "born" | "died">) => (l.born || l.died ? `${l.born ?? ""}–${l.died ?? ""}` : "");
