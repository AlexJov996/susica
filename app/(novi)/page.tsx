import { Census, type Popis } from "@/components/home/Census";
import { FromBooks } from "@/components/home/FromBooks";
import { Loze } from "@/components/home/Loze";
import { WhatIs } from "@/components/home/WhatIs";
import { Odometer, type OdometerItem } from "@/components/scenes/Odometer";
import { WindowGrow } from "@/components/scenes/WindowGrow";
import { loadCollection } from "@/lib/content/load";
import { getPhoto } from "@/lib/content/photos";
import type { BasePage, Tacka } from "@/lib/content/types";

export default async function HomePage() {
  const [tacke, brojevi] = await Promise.all([loadCollection<Tacka>("letopis"), loadCollection<BasePage & { popisi: Popis[]; istaknuto: number[] }>("brojevi")]);
  const onHome = tacke.filter((t) => t.onHome);
  const items: OdometerItem[] = await Promise.all(
    onHome.map(async (t) => ({ year: t.slug.slice(0, 4), yearLabel: t.yearLabel, title: t.title, summary: t.summary, href: `/letopis/${t.slug}`, photo: await getPhoto(t.hero) })),
  );
  const popisi = brojevi.find((b) => b.slug === "popisi");
  const [hero, krstic, jevtic] = await Promise.all([getPhoto("jevtic/1-05.webp"), getPhoto("krstic/korica.webp"), getPhoto("jevtic/1-01.webp")]);

  return (
    <>
      <WindowGrow
        photo={hero}
        lineA="Сушица,"
        lineB="седам векова опстанка"
        lead="Српско село код Грачанице, први пут записано у повељи краља Милутина 1321. Ово је његов летопис."
        cta={{ href: "/letopis", label: "Летопис села" }}
      />
      <WhatIs />
      {items.length > 0 && <Odometer items={items} heading="Летопис, година по година" />}
      <Loze />
      {popisi && <Census popisi={popisi.popisi} istaknuto={popisi.istaknuto} />}
      <FromBooks krstic={krstic} jevtic={jevtic} />
    </>
  );
}
