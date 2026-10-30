import { checkAll } from "../lib/links/checkAll";
import { getSite } from "../lib/links/site";

(async () => {
  const site = await getSite();
  const { errors, warnings } = await checkAll(site);
  for (const w of warnings) console.warn(`warning  ${w}`);
  for (const e of errors) console.error(`error    ${e}`);
  console.log(`check-links: ${site.pages.size} pages, ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
