import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { Sources } from "@/components/page/Sources";
import { loadOKnjigama } from "@/lib/content/load";
import { getSite, renderInSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "О књигама",
  description: "Две књиге о Сушици: Крста Г. Крстић (1998) и Ђорђе и Небојша Јевтић (2020), аутори, рецензије и како их навести.",
};

export default async function OKnjigamaPage() {
  const [site, o] = await Promise.all([getSite(), loadOKnjigama()]);
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: o.title }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">{o.title}</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">{o.summary}</p>
      <div className="prose-film mt-14" dangerouslySetInnerHTML={{ __html: renderInSite(o.bodyMd, site).html }} />
      <Sources sources={o.sources} />
    </div>
  );
}
