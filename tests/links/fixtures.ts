import type { BasePage, Tacka } from "@/lib/content/types";
import type { RegistryInput } from "@/lib/links/registry";

const page = (p: Partial<BasePage> & Pick<BasePage, "slug" | "title" | "collection">): BasePage => ({
  type: "x", summary: "s", sources: ["src"], bodyMd: "", bodyHtml: "", file: `${p.slug}.md`, ...p,
});

export const tacka = (slug: string, title: string, year: number | string, order: number, extra: Partial<Tacka> = {}): Tacka =>
  ({ ...page({ slug, title, collection: "letopis" }), type: "tacka", year, yearLabel: String(year), order, onHome: true, ...extra }) as Tacka;

export const input: RegistryInput = {
  families: [{ slug: "krstic", surname: "Крстић", branch: null }],
  people: [
    { slug: "ivko", name: "Ивко", familySlug: "krstic", birthYear: null },
    { slug: "jovan-1860", name: "Јован", familySlug: "krstic", birthYear: 1860 },
    { slug: "jovan-1912", name: "Јован", familySlug: "krstic", birthYear: 1912 },
    { slug: "jordan", name: "Јордан", familySlug: "krstic", birthYear: 1912 },
  ],
  pages: [
    tacka("1455-defter", "Турски дефтер", 1455, 3),
    tacka("1690-seoba", "Велика сеоба", "1690–1737", 5),
    page({ slug: "dojan-bunar", title: "Дојан бунар", collection: "atar", aliases: ["Доњи бунар"] }),
  ],
};
