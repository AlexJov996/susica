import type { Metadata } from "next";
import Link from "next/link";
import { splitFile } from "@/lib/admin/file";
import { requireActor, when } from "@/lib/admin/guard";
import { listDrafts } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Моје измене" };
export const dynamic = "force-dynamic";

const STATE: Record<string, [string, string]> = {
  DRAFT: ["draft", "Нацрт"], WAITING: ["wait", "Чека одобрење"], RETURNED: ["ret", "Враћено"], PUBLISHED: ["pub", "Објављено"], DISCARDED: ["", "Одбачено"],
};

export default async function MojePage({ searchParams }: { searchParams: Promise<{ poslato?: string }> }) {
  const actor = await requireActor();
  const { poslato } = await searchParams;
  const drafts = (await listDrafts({ authorId: actor.id })).filter((d) => d.status !== "DISCARDED");
  return (
    <main className="adm-main">
      <h1>Моје измене</h1>
      <p className="adm-sub">Ваши нацрти и захтеви, најновији први.</p>
      {poslato && <p className="adm-note ok" role="status">Измена је послата на одобрење. Јавићемо вам мејлом када уредник одлучи.</p>}
      {!drafts.length && <p className="adm-sub">Још немате измена. Почните са <Link href="/admin/strane">списком страна</Link>.</p>}
      {drafts.map((d) => {
        const [pill, label] = STATE[d.status];
        const title = splitFile(d.content).fields.title ?? d.path;
        return (
          <div key={d.id} className="adm-row">
            <Link className="t" href={`/admin/strane/${d.path.replace(/^wiki\//, "")}`}>{title}</Link>
            <span className="when">{when(d.status === "WAITING" ? d.submittedAt : d.status === "DRAFT" ? d.updatedAt : (d.decidedAt ?? d.updatedAt))}</span>
            <span className={`adm-pill ${pill}`}>{label}</span>
            {d.status === "RETURNED" && d.comment && <p className="adm-note ret" style={{ flexBasis: "100%", margin: 0 }}>Уредник: {d.comment}</p>}
          </div>
        );
      })}
    </main>
  );
}
