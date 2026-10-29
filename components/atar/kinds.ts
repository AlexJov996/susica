import type { MestoKind } from "@/lib/content/types";

/** Layers of the map and groups of the list, in this order, with their Serbian names. */
export const KINDS: { kind: MestoKind; plural: string; one: string }[] = [
  { kind: "voda", plural: "Воде", one: "Вода" },
  { kind: "brdo", plural: "Брда", one: "Брдо" },
  { kind: "potez", plural: "Потези", one: "Потез" },
  { kind: "objekat", plural: "Објекти", one: "Објекат" },
];

export const kindName = (k: MestoKind) => KINDS.find((x) => x.kind === k)!.one;
