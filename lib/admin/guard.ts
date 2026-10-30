import { redirect } from "next/navigation";
import { currentActor, type CurrentActor } from "./auth";

/** The signed-in admin of a page, or off to the sign-in page (an expired or deactivated session). */
export async function requireActor(): Promise<CurrentActor> {
  const actor = await currentActor();
  if (!actor) redirect("/admin/prijava");
  return actor;
}

/** Relative time in Serbian for the lists: „пре 5 минута“, „јуче“, a date after that. */
export function when(d: Date | null | undefined): string {
  if (!d) return "";
  const min = Math.round((Date.now() - d.getTime()) / 60_000);
  if (min < 1) return "управо";
  if (min < 60) return `пре ${min} мин.`;
  const h = Math.round(min / 60);
  if (h < 24) return `пре ${h} ч.`;
  if (h < 48) return "јуче";
  return d.toLocaleDateString("sr-Cyrl-RS", { day: "numeric", month: "long", year: "numeric" });
}
