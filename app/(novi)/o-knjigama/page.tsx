import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { Sources } from "@/components/page/Sources";
import { embedPhotos, photoEmbeds } from "@/lib/content/embeds";
import { loadOKnjigama } from "@/lib/content/load";
import { getPhoto, type PhotoInfo } from "@/lib/content/photos";
import { getSite, renderInSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "О књигама",
  description: "Две књиге о Сушици: Крста Г. Крстић (1998) и Ђорђе и Небојша Јевтић (2020), аутори, рецензије и како их навести.",
};

export default async function OKnjigamaPage() {
  const [site, o] = await Promise.all([getSite(), loadOKnjigama()]);
  const embedded = await Promise.all(photoEmbeds(o.bodyMd).map(async (f) => [f, await getPhoto(f)] as const));
  const html = embedPhotos(renderInSite(o.bodyMd, site).html, new Map(embedded.filter((e): e is [string, PhotoInfo] => !!e[1])));
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: o.title }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">{o.title}</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">{o.summary}</p>
      <div className="prose-film mt-14" dangerouslySetInnerHTML={{ __html: html }} />
      <Sources sources={o.sources} />
    </div>
  );
}
