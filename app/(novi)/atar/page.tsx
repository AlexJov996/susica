import type { Metadata } from "next";
import { AtarMap } from "@/components/atar/AtarMap";
import { PlaceList } from "@/components/atar/PlaceList";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { Sources } from "@/components/page/Sources";
import { loadAtarIntro } from "@/lib/content/load";
import { getSite } from "@/lib/links/site";
import { mapPlaces } from "@/lib/atar/places";

export const metadata: Metadata = {
  title: "Атар",
  description: "Сушички атар на скици разграничења: воде, брда, потези и објекти, свако место са својом страном.",
};

export default async function AtarPage() {
  const [site, intro] = await Promise.all([getSite(), loadAtarIntro()]);
  const places = mapPlaces(site);
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Атар" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Атар</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">{intro.summary}</p>
      <div className="mt-12 max-w-6xl">
        <AtarMap places={places} route={intro.route} />
      </div>
      <div className="prose-film mt-16" dangerouslySetInnerHTML={{ __html: intro.bodyHtml }} />
      <section aria-labelledby="mesta" className="mt-20">
        <h2 id="mesta" className="text-[clamp(1.75rem,3vw,2.25rem)]">Места</h2>
        <div className="mt-8">
          <PlaceList places={places} names={intro.names} />
        </div>
      </section>
      <Sources sources={intro.sources} />
    </div>
  );
}
