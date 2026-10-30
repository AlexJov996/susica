import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { splitFile } from "@/lib/admin/file";
import { requireActor, when } from "@/lib/admin/guard";
import { listDrafts } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Захтеви" };
export const dynamic = "force-dynamic";

export default async function ZahteviPage({ searchParams }: { searchParams: Promise<{ odobreno?: string; vraceno?: string }> }) {
  const actor = await requireActor();
  if (actor.role !== "OWNER") redirect("/admin/strane");
  const { odobreno, vraceno } = await searchParams;
  const waiting = await listDrafts({ status: ["WAITING"] });
  const decided = (await listDrafts({ status: ["PUBLISHED", "RETURNED"] })).filter((d) => d.decidedAt).slice(0, 15);
  const row = (d: (typeof waiting)[number], href: string, extra?: React.ReactNode) => (
    <div key={d.id} className="adm-row">
      <Link className="t" href={href}>{splitFile(d.content).fields.title ?? d.path}</Link>
      <span className="when">{d.author.name} · {when(d.submittedAt ?? d.updatedAt)}</span>
      {extra}
    </div>
  );
  return (
    <main className="adm-main">
      <h1>Захтеви за објаву</h1>
      <p className="adm-sub">Измене које аутори чекају да одобрите. Свака је једна страна.</p>
      {odobreno && <p className="adm-note ok" role="status">Измена је одобрена. Сајт ће бити објављен за 2–3 минута, а аутор је добио мејл.</p>}
      {vraceno && <p className="adm-note ok" role="status">Измена је враћена аутору са вашим коментаром.</p>}
      <section className="adm-group">
        <h3>Чекају одобрење ({waiting.length})</h3>
        {!waiting.length && <p className="adm-sub">Нема захтева који чекају.</p>}
        {waiting.map((d) => row(d, `/admin/zahtevi/${d.id}`, <Link className="adm-btn small main" href={`/admin/zahtevi/${d.id}`}>Погледај</Link>))}
      </section>
      {decided.length > 0 && (
        <section className="adm-group">
          <h3>Недавно решено</h3>
          {decided.map((d) =>
            row(d, `/admin/strane/${d.path.replace(/^wiki\//, "")}`, <span className={`adm-pill ${d.status === "PUBLISHED" ? "pub" : "ret"}`}>{d.status === "PUBLISHED" ? "Објављено" : "Враћено"}</span>),
          )}
        </section>
      )}
    </main>
  );
}
