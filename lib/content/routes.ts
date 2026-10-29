import type { Collection } from "./types";

// Routes of the new site that exist right now. Navigation, home sections and the link registry only point
// at these, so nothing links to a page that has not been built yet (spec §5, switch-over).
export const ENABLED_ROUTES: string[] = ["/", "/letopis", "/loze", "/atar", "/crkva", "/zivot", "/ljudi", "/spomen", "/brojevi", "/dokumenti", "/galerija", "/recnik", "/o-knjigama"];

export const isEnabled = (route: string) => ENABLED_ROUTES.includes(route);

const ALL: Collection[] = ["letopis", "atar", "crkva", "zivot", "ljudi", "spomen", "dokumenti", "brojevi"];

/** Collections whose pages exist as routes and may therefore be linked from text. */
export function linkableCollections(routes: string[] = ENABLED_ROUTES): Collection[] {
  return ALL.filter((c) => routes.includes(`/${c}`));
}
