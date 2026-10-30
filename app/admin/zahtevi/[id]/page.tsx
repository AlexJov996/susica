import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Review } from "@/components/admin/Review";
import { changedFields, linkChanges, plainText, wordDiff, type Part } from "@/lib/admin/diff";
import { blobSha, splitFile } from "@/lib/admin/file";
import { requireActor, when } from "@/lib/admin/guard";
import { validateDraft } from "@/lib/admin/publish";
import { getDraft } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Захтев" };
export const dynamic = "force-dynamic";

function Side({ parts, keep }: { parts: Part[]; keep: "-" | "+" }) {
  return (
    <div className="adm-diff-text">
      {parts.filter((p) => p.op === "=" || p.op === keep).map((p, i) => (p.op === "=" ? <span key={i}>{p.text}</span> : keep === "-" ? <del key={i}>{p.text}</del> : <ins key={i}>{p.text}</ins>))}
    </div>
  );
}

export default async function ZahtevPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor();
  if (actor.role !== "OWNER") redirect("/admin/strane");
  const draft = await getDraft((await params).id);
  if (!draft) notFound();
  const published = await readFile(join(process.cwd(), draft.path), "utf-8");
  const before = splitFile(published);
  const after = splitFile(draft.content);
  const fields = changedFields(before.fields, after.fields);
  const parts = wordDiff(plainText(before.body), plainText(after.body));
  const links = linkChanges(before.body, after.body);
  const wordsChanged = parts.some((p) => p.op !== "=");
  // same words, different markup: bold, headings, quotes or link addresses (listed under „Везе“)
  const markupOnly = !wordsChanged && before.body !== after.body;
  const waiting = draft.status === "WAITING";
  const errors = waiting ? await validateDraft(draft) : [];
  const moved = blobSha(published) !== draft.baseSha;

  return (
    <main className="adm-main">
      <p className="adm-crumb"><Link href="/admin/zahtevi">Захтеви</Link></p>
      <h1>{after.fields.title ?? draft.path}</h1>
      <p className="adm-sub">{draft.author.name} · послато {when(draft.submittedAt ?? draft.updatedAt)} · {draft.path}</p>
      {!waiting && <p className="adm-note info">Овај захтев је већ решен ({draft.status === "PUBLISHED" ? "објављен" : draft.status === "RETURNED" ? "враћен" : "одбачен"}).</p>}
      {moved && <p className="adm-note err">Објављена страна се променила откад је аутор почео нацрт. Вратите измену аутору: када је поново сачува, пренеће се на нову верзију.</p>}
      {waiting && (errors.length ? (
        <div className="adm-note err"><b>Провера: измена би покварила сајт.</b><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>
      ) : (
        <p className="adm-note ok">Провера: све везе и подаци су у реду.</p>
      ))}

      <div className="adm-actions" style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}>
        <a className="adm-btn" href={`/api/admin/pregled?d=${draft.id}`} target="_blank" rel="noopener">👁 Погледај на сајту</a>
      </div>

      {fields.map((f) => (
        <section key={f.label}>
          <h2>{f.label}</h2>
          <div className="adm-diff">
            <div><p className="label">Пре</p><div className="adm-diff-text"><del>{f.before || "—"}</del></div></div>
            <div><p className="label">После</p><div className="adm-diff-text"><ins>{f.after || "—"}</ins></div></div>
          </div>
        </section>
      ))}
      {(links.removed.length > 0 || links.added.length > 0) && (
        <section>
          <h2>Везе</h2>
          <div className="adm-diff">
            <div><p className="label">Уклоњене</p><div className="adm-diff-text">{links.removed.length ? links.removed.map((l) => <div key={l}><del>{l}</del></div>) : "—"}</div></div>
            <div><p className="label">Додате</p><div className="adm-diff-text">{links.added.length ? links.added.map((l) => <div key={l}><ins>{l}</ins></div>) : "—"}</div></div>
          </div>
        </section>
      )}
      <section>
        <h2>Текст</h2>
        {markupOnly && <p className="adm-note info">Речи су исте; промењено је обликовање (подебљано, наслови, цитати) или адресе веза. Погледајте страну на сајту.</p>}
        {wordsChanged ? (
          <div className="adm-diff">
            <div><p className="label">Пре</p><Side parts={parts} keep="-" /></div>
            <div><p className="label">После</p><Side parts={parts} keep="+" /></div>
          </div>
        ) : (
          !markupOnly && <p className="adm-sub">Текст није мењан.</p>
        )}
      </section>
      {waiting && <Review id={draft.id} blocked={errors.length > 0 || moved} />}
    </main>
  );
}
