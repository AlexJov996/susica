import { join } from "node:path";
import { checkSite } from "../lib/links/check";
import { getSite } from "../lib/links/site";

(async () => {
  const site = await getSite();
  const { errors, warnings } = checkSite(site, { photosDir: join(process.cwd(), "public/photos") });
  for (const w of warnings) console.warn(`warning  ${w}`);
  for (const e of errors) console.error(`error    ${e}`);
  console.log(`check-links: ${site.pages.size} pages, ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
