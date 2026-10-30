import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { LineChart } from "@/components/brojevi/LineChart";
import { galleryGroups } from "@/lib/content/gallery";
import type { PhotoMeta } from "@/lib/content/photos";
import type { BasePage, Tabela } from "@/lib/content/types";
import { checkHrefs, checkSite } from "@/lib/links/check";
import { assembleSite, kudaDalje } from "@/lib/links/site";

const pg = (p: Record<string, unknown>) => ({ summary: "s", sources: ["x"], bodyHtml: "", bodyMd: "", file: `${p.slug}.md`, ...p }) as unknown as BasePage;
const point = pg({ type: "tacka", collection: "letopis", slug: "1455-defter", title: "Дефтер", year: 1455, yearLabel: "1455", order: 1, onHome: true, bodyMd: "[[spomen:g|г]]" });
const group = pg({ type: "spomen", collection: "spomen", slug: "g", title: "Група", order: 1, years: "x", names: [{ name: "Неко Нико" }], hero: "jevtic/1-01.webp", bodyMd: "[[letopis:1455-defter|1455]]" });

test("a hand-written link to a page that is only an anchor (/spomen/g) is reported; the anchor itself passes", () => {
  const site = assembleSite({ families: [], people: [] }, [point, group], { linkPeople: false });
  const errors = checkHrefs([{ file: "a.tsx", href: "/spomen/g" }, { file: "b.tsx", href: "/spomen#g" }, { file: "c.tsx", href: "/letopis/1455-defter" }], site, ["/", "/spomen", "/letopis"]);
  expect(errors).toEqual([expect.stringContaining("a.tsx: link /spomen/g")]);
});

test("Куда даље takes a linked page's picture by its real address", () => {
  const site = assembleSite({ families: [], people: [] }, [point, group], { linkPeople: false });
  const item = kudaDalje(site.pages.get("letopis:1455-defter")!, site).find((i) => i.href === "/spomen#g");
  expect(item?.hero).toBe("jevtic/1-01.webp");
});

test("a letopis point that names a document with no page is an error once documents are live", () => {
  const doc = pg({ type: "dokument", collection: "dokumenti", slug: "povelja-1321", title: "Повеља", order: 1, year: "1321", transcript: false, bodyMd: "[[letopis:1455-defter|1455]]" });
  const bad = pg({ ...point, documents: ["defter-1455"] });
  const r = checkSite(assembleSite({ families: [], people: [] }, [bad, group, doc], { linkPeople: false }), { photosDir: "tests/fixtures/photos" });
  expect(r.errors).toContainEqual(expect.stringContaining('document "defter-1455" has no page'));
});

test("when two point labels collide, a highlighted census keeps its label", () => {
  const t = {
    type: "tabela", collection: "brojevi", slug: "popisi", title: "Пописи", summary: "s", order: 1, sources: ["x"], bodyMd: "", bodyHtml: "", file: "p.md",
    columns: [{ key: "godina", label: "Година", num: true }, { key: "zitelji", label: "Житељи", num: true }],
    rows: [{ godina: 1945, zitelji: 555 }, { godina: 1948, zitelji: 575 }, { godina: 1961, zitelji: 757 }, { godina: 1991, zitelji: 614 }],
    chart: { kind: "line", x: "godina", y: ["zitelji"] },
    istaknuto: [1948, 1961, 1991],
  } as Tabela;
  const html = renderToString(LineChart({ table: t }));
  expect(html).toContain(">575<");
  expect(html).not.toContain(">555<");
  expect(html).toContain("<title>1945: 555</title>");
});

test("facsimiles from the appendix of part 4 are grouped as „Прилози и документа“", () => {
  const m = (file: string): PhotoMeta => ({ file, caption: "к", source: "Јевтић 2020, део 4", author: "", skip: false });
  const site = assembleSite({ families: [], people: [] }, [], { linkPeople: false });
  const groups = galleryGroups(site, new Map([m("jevtic/4-03.webp"), m("jevtic/4-31.webp"), m("jevtic/4-44.webp")].map((x) => [x.file, x])));
  expect(groups.map((g) => [g.title, g.photos.map((p) => p.file)])).toEqual([
    ["Нови сјај новостаре цркве", ["jevtic/4-03.webp"]],
    ["Прилози и документа", ["jevtic/4-31.webp", "jevtic/4-44.webp"]],
  ]);
});

test("a tree person claimed by a personality is still named by the pages that name the personality", () => {
  const l = pg({ type: "licnost", collection: "ljudi", slug: "krsta-krstic", title: "Крста Крстић", order: 1, role: "писац", person: "krstic/krsta-1928", bodyMd: "[[letopis:1455-defter|1455]]" });
  const t = pg({ type: "tema", collection: "zivot", slug: "skola", title: "Школа", order: 1, bodyMd: "Крста Крстић је учио децу." });
  const site = assembleSite({ families: [{ slug: "krstic", surname: "Крстић", branch: null }], people: [{ slug: "krsta-1928", name: "Крста", familySlug: "krstic", birthYear: 1928 }] }, [l, t, point], { linkPeople: true });
  const hrefs = (site.backlinks.get("person:krstic/krsta-1928") ?? []).map((r) => r.href);
  expect(hrefs).toContain("/ljudi/krsta-krstic");
  expect(hrefs).toContain("/zivot/skola");
});

test("a hand-written link to an /api/ route is not a page and is not reported", () => {
  const site = assembleSite({ families: [], people: [] }, [point, group], { linkPeople: false });
  expect(checkHrefs([{ file: "components/layout/DraftStrip.tsx", href: "/api/admin/pregled?izlaz=1" }], site, ["/"])).toEqual([]);
});
