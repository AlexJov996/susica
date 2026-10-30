import type { Metadata } from "next";
import { AtarOverview } from "@/components/admin/AtarOverview";
import { adminPlaces } from "@/lib/admin/atar";
import { requireActor } from "@/lib/admin/guard";
import { lockedFor } from "@/lib/admin/rules";
import { openDrafts } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Мапа атара" };
export const dynamic = "force-dynamic";

export default async function MapaPage() {
  const actor = await requireActor();
  const [places, open] = await Promise.all([adminPlaces(), openDrafts()]);
  const rows = places.map((p) => {
    const d = open.get(p.path);
    const draft = d ? (lockedFor(actor, { authorId: d.authorId, authorName: d.author.name, status: d.status }) ?? (d.status === "WAITING" ? "ваш нацрт чека одобрење" : "ваш нацрт")) : null;
    return { ...p, draft };
  });
  return (
    <main className="adm-main">
      <h1>Мапа атара</h1>
      <p className="adm-sub">Сва места атара на скици разграничења. Ако је неко место на погрешном месту, отворите га и поставите тачку где треба. Сајт се не мења док измену не одобри уредник.</p>
      <AtarOverview places={rows} />
    </main>
  );
}
