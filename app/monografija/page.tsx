// app/monografija/page.tsx
import type { Metadata } from "next";
import { SectionHero } from "@/components/sections/SectionHero";
import { SectionBlocks } from "@/components/sections/SectionBlocks";
import { SectionTOC } from "@/components/sections/SectionTOC";
import { indexHero, indexIntro } from "@/content/sections/_index";
import { isMediaReady, heroPaths } from "@/content/sections/registry";

export const metadata: Metadata = {
  title: "Монографија",
  description: "Монографија Сушице код Грачанице — део по део, са анимираним уводима.",
};

export default function MonografijaIndex() {
  const ready = isMediaReady("_index");
  const paths = heroPaths("_index");
  return (
    <article>
      <SectionHero
        kicker="Монографија"
        title="Сушица код Грачанице"
        summary="Хроника једног косовског села — део по део."
        ready={ready} mp4={paths.mp4} webm={paths.webm} poster={paths.poster}
        alt={indexHero.alt}
      />
      <div className="container-wide py-16 md:py-24 grain">
        <SectionBlocks blocks={indexIntro} />
        <div className="mt-14">
          <SectionTOC />
        </div>
      </div>
    </article>
  );
}
