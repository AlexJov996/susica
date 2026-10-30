import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import { DiscardButton } from "@/components/admin/DiscardButton";
import { RegisterForm } from "@/components/admin/RegisterForm";
import { blobSha } from "@/lib/admin/file";
import { requireActor, when } from "@/lib/admin/guard";
import { readRows } from "@/lib/admin/register";
import { canPreview, lockedFor } from "@/lib/admin/rules";
import { openDraftFor } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Слике" };
export const dynamic = "force-dynamic";

const PATH = "wiki/photos.md";

export default async function SlikePage() {
  const actor = await requireActor();
  const disk = await readFile(join(process.cwd(), PATH), "utf-8");
  const open = await openDraftFor(PATH);
  const locked = open && lockedFor(actor, { authorId: open.authorId, authorName: open.author.name, status: open.status });
  const own = open && open.authorId === actor.id ? open : null;
  return (
    <main className="adm-main">
      <h1>Слике</h1>
      <p className="adm-sub">Натписи, извори и аутори свих слика сајта. Нове слике се додају на страни на којој се приказују.</p>
      {locked ? (
        <>
          <p className="adm-note info">🔒 {locked} ({when(open.updatedAt)}). Регистар се не може мењати док се тај нацрт не реши.</p>
          <div className="adm-actions" style={{ borderTop: 0 }}>
            {canPreview(actor, open) && <a className="adm-btn" href={`/api/admin/pregled?d=${open.id}`} target="_blank" rel="noopener">👁 Погледај нацрт</a>}
            {actor.role === "OWNER" && <DiscardButton id={open.id} />}
          </div>
        </>
      ) : (
        <>
          {own && own.baseSha !== blobSha(disk) && <p className="adm-note info">Регистар се променио откад сте почели. Када сачувате, ваше измене ће бити пренете на нову верзију.</p>}
          {own?.status === "RETURNED" && own.comment && <p className="adm-note ret"><b>Уредник је вратио измене:</b> {own.comment}</p>}
          <RegisterForm rows={readRows(own?.content ?? disk)} draftId={own?.id} />
        </>
      )}
    </main>
  );
}
