import type React from "react";
import { embedPhotos, photoEmbeds } from "@/lib/content/embeds";
import { getPhoto, type PhotoInfo } from "@/lib/content/photos";
import type { KudaDaljeItem, RenderedPage } from "@/lib/links/site";
import type { PageRef } from "@/lib/links/backlinks";
import { Breadcrumbs } from "./Breadcrumbs";
import { Figure } from "./Figure";
import { KudaDalje } from "./KudaDalje";
import { MentionedIn } from "./MentionedIn";
import { NextPrev } from "./NextPrev";
import { Sources } from "./Sources";

export interface ArticleProps {
  page: RenderedPage;
  crumbs: { href?: string; label: string }[];
  /** Large figure above the title, e.g. the year of a timeline point. */
  marker?: string;
  backlinks: PageRef[];
  kudaDalje: KudaDaljeItem[];
  prev?: { href: string; label: string; title: string };
  next?: { href: string; label: string; title: string };
  /** Extra blocks after the text and before the sources (a map of the place, „Где“). */
  children?: React.ReactNode;
}

/** One reading page: summary, picture, the book text, its sources, where else it is mentioned, and where to go next. */
export async function Article({ page, crumbs, marker, backlinks, kudaDalje, prev, next, children }: ArticleProps) {
  const hero = await getPhoto(page.hero);
  const embedded = await Promise.all(photoEmbeds(page.bodyMd).map(async (f) => [f, await getPhoto(f)] as const));
  const html = embedPhotos(page.html, new Map(embedded.filter((e): e is [string, PhotoInfo] => !!e[1])));
  return (
    <article>
      <header className="px-[var(--margin)] pt-32 md:pt-40">
        <Breadcrumbs items={crumbs} />
        {marker && <p className="nums font-display text-[clamp(4rem,12vw,10rem)] leading-[0.9] tracking-[-0.04em] text-film-gold">{marker}</p>}
        <h1 className="mt-4 max-w-[18ch] text-[clamp(2.5rem,5.5vw,4.75rem)]">{page.title}</h1>
        <p className="mt-6 max-w-[48ch] text-[1.25rem] leading-[1.45] md:text-[1.375rem]">{page.summary}</p>
      </header>
      <Figure photo={hero} priority className="mx-[var(--margin)] mt-12 max-w-5xl" />
      <div className="px-[var(--margin)]">
        <div className="prose-film mt-14" dangerouslySetInnerHTML={{ __html: html }} />
        {children}
        <Sources sources={page.sources} />
        <MentionedIn refs={backlinks} />
        <NextPrev prev={prev} next={next} />
      </div>
      <KudaDalje items={kudaDalje} />
    </article>
  );
}
