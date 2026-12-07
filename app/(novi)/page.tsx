import { Atar, homePlaces } from "@/components/home/Atar";
import { Census, censusRows } from "@/components/home/Census";
import { Crkva } from "@/components/home/Crkva";
import { FromBooks } from "@/components/home/FromBooks";
import { Loze } from "@/components/home/Loze";
import { WhatIs } from "@/components/home/WhatIs";
import { Odometer, type OdometerItem } from "@/components/scenes/Odometer";
import { WindowGrow } from "@/components/scenes/WindowGrow";
import { mapPlaces } from "@/lib/atar/places";
import { loadAtarIntro, loadCollection, loadCrkvaIntro } from "@/lib/content/load";
import { getSite } from "@/lib/links/site";
import { getPhoto } from "@/lib/content/photos";
import type { Tabela, Tacka } from "@/lib/content/types";

export default async function HomePage() {
  const [tacke, brojevi] = await Promise.all([loadCollection<Tacka>("letopis"), loadCollection<Tabela & { istaknuto: number[] }>("brojevi")]);
  const onHome = tacke.filter((t) => t.onHome);
  const items: OdometerItem[] = await Promise.all(
    onHome.map(async (t) => ({ year: t.slug.slice(0, 4), yearLabel: t.yearLabel, title: t.title, summary: t.summary, href: `/letopis/${t.slug}`, photo: await getPhoto(t.hero) })),
  );
  const popisi = brojevi.find((b) => b.slug === "popisi");
  const [hero, krstic, jevtic, milic] = await Promise.all([getPhoto("jevtic/1-05.webp"), getPhoto("krstic/korica.webp"), getPhoto("jevtic/1-01.webp"), getPhoto("milic/korica.webp")]);
  const [site, atar, crkva] = await Promise.all([getSite(), loadAtarIntro(), loadCrkvaIntro()]);
  const places = homePlaces(mapPlaces(site), tacke.map((t) => t.places ?? []));
  // the church in three pictures: the rebuilt iconostasis, the old oaks, the fresco
  const crkvaPhotos = (await Promise.all(["jevtic/3-27.webp", "jevtic/3-14.webp", "jevtic/4-10.webp"].map((f) => getPhoto(f)))).filter((p) => !!p);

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
      <Atar places={places} summary={atar.summary} />
      <Crkva photos={crkvaPhotos} summary={crkva.summary} />
      {popisi && <Census popisi={censusRows(popisi)} istaknuto={popisi.istaknuto} />}
      <FromBooks krstic={krstic} jevtic={jevtic} milic={milic} />
    </>
  );
}
