// Routes of the new site that exist right now. Navigation and home sections only link to these,
// so nothing points at a page that has not been built yet (spec §5, switch-over).
export const ENABLED_ROUTES: string[] = ["/", "/letopis"];

export const isEnabled = (route: string) => ENABLED_ROUTES.includes(route);
