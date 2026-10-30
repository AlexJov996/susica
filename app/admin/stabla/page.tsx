import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { PageList } from "@/components/admin/PageList";
import { requireActor, when } from "@/lib/admin/guard";
import { editableFiles, listRows } from "@/lib/admin/pages";
import { lastPublished, openDrafts } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Стабла" };
export const dynamic = "force-dynamic";

export default async function StablaPage() {
  const actor = await requireActor();
  const [files, open, published] = await Promise.all([editableFiles(), openDrafts(), lastPublished()]);
  const rows = listRows(files.filter((f) => f.section === "Стабла"), open, published, actor, (p) => readFileSync(join(process.cwd(), p), "utf-8")).map((r) => ({
    path: r.path, section: r.section, title: r.title, state: r.state, label: r.label, locked: r.locked,
    who: r.draft ? `${r.draft.authorId === actor.id ? "ваш нацрт" : r.draft.author.name} · ${when(r.draft.updatedAt)}` : undefined,
  }));
  return (
    <main className="adm-main">
      <h1>Породична стабла</h1>
      <p className="adm-sub">Изаберите кућу: можете мењати опис куће и стабло — особе, године, супружнике и ко је чије дете. Ништа се не мења на сајту док измену не одобри уредник.</p>
      <PageList rows={rows} />
    </main>
  );
}
