import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Review } from "@/components/admin/Review";
import { changedFields, changedValues, linkChanges, outsideTree, plainText, treeChanges, wordDiff, type Part } from "@/lib/admin/diff";
import { readHouse } from "@/lib/admin/tree";
import { CoordsDiff } from "@/components/admin/CoordsDiff";
import { coordsChange } from "@/lib/admin/coords";
import { specsFor } from "@/lib/admin/schema";
import { parse } from "yaml";
import { blobSha, splitFile } from "@/lib/admin/file";
import { requireActor, when } from "@/lib/admin/guard";
import { validateDraft } from "@/lib/admin/publish";
import { changedRows } from "@/lib/admin/register";
import { draftImages, getDraft } from "@/lib/admin/store";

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
  const front = (t: string) => (parse(/^---\n([\s\S]*?)\n---/.exec(t)?.[1] ?? "") ?? {}) as Record<string, unknown>;
  const beforeData = front(published);
  const data = changedValues(specsFor(draft.path, beforeData), beforeData, front(draft.content));
  const position = coordsChange(specsFor(draft.path, beforeData), beforeData, front(draft.content));
  const house = draft.path.startsWith("wiki/families/");
  const tree = house ? treeChanges(draft.path, published, draft.content) : null;
  const outside = house ? outsideTree(published, draft.content) : [];
  // a house: the description is its text (the tree is listed person by person)
  const text = (t: string, body: string) => (house ? readHouse(t).description.map((b) => b.text).join("\n\n") : plainText(body));
  const parts = wordDiff(text(published, before.body), text(draft.content, after.body));
  const links = linkChanges(before.body, after.body);
  const wordsChanged = parts.some((p) => p.op !== "=");
  // same words, different markup: bold, headings, quotes or link addresses (listed under „Везе“)
  const markupOnly = !house && !wordsChanged && before.body !== after.body;
  const waiting = draft.status === "WAITING";
  const pictures = await draftImages(draft.id);
  const errors = waiting ? await validateDraft({ ...draft, images: pictures.map((p) => p.file) }) : [];
  const register = draft.path === "wiki/photos.md" ? changedRows(published, draft.content) : null;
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

      {pictures.length > 0 && (
        <section>
          <h2>Нове слике</h2>
          <ul className="pp-grid">
            {pictures.map((p) => (
              <li key={p.id}>
                <a href={`/api/admin/slika/${p.id}`} target="_blank" rel="noopener" className="rev-pic">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/admin/slika/${p.id}`} alt="" />
                  <span><b>{p.caption}</b><br />{[p.author, p.source].filter(Boolean).join(" · ")}<br /><small>{p.width}×{p.height}</small></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {register && (
        <section>
          <h2>Измењене слике у регистру ({register.length})</h2>
          {register.map((r) => (
            <div key={r.file} className="adm-row" style={{ alignItems: "flex-start" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/photos/${r.file}`} alt="" style={{ width: 140, borderRadius: 8 }} />
              <div style={{ flex: 1 }}>
                <p className="reg-file">{r.file}</p>
                {(["caption", "source", "author", "skip"] as const).filter((k) => !r.before || r.before[k] !== r.after[k]).map((k) => (
                  <p key={k} style={{ margin: "4px 0" }}>
                    <b>{{ caption: "Натпис", source: "Извор", author: "Аутор", skip: "Скривена" }[k]}:</b>{" "}
                    <del className="rev-del">{r.before ? String(r.before[k] === true ? "да" : r.before[k] || "—") : "—"}</del> → <ins className="rev-ins">{String(r.after[k] === true ? "да" : r.after[k] || "—")}</ins>
                  </p>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
      {position && (
        <section>
          <h2>Положај на скици</h2>
          <p className="adm-sub">Испрекидана тачка је где је место сада, жута где ће бити.</p>
          <CoordsDiff before={position.before} after={position.after} />
        </section>
      )}
      {data.length > 0 && (
        <section>
          <h2>Подаци</h2>
          {data.map((d) => (
            <div key={d.label} className="adm-diff" style={{ marginBottom: 12 }}>
              <div><p className="label">{d.label} — пре</p><div className="adm-diff-text"><del>{d.before}</del></div></div>
              <div><p className="label">{d.label} — после</p><div className="adm-diff-text"><ins>{d.after}</ins></div></div>
            </div>
          ))}
        </section>
      )}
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
      {tree && (
        <section>
          <h2>Стабло</h2>
          {outside.length > 0 && (
            <div className="adm-note err">
              <b>Нацрт мења и део фајла који уређивач стабла не мења:</b>
              <pre style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{outside.join("\n")}</pre>
            </div>
          )}
          {!tree.added.length && !tree.removed.length && !tree.changed.length && !tree.moved.length && !outside.length && <p className="adm-sub">Стабло није мењано.</p>}
          {tree.changed.length > 0 && (
            <>
              <p className="label">Промењено ({tree.changed.length})</p>
              {tree.changed.map((c, i) => (
                <div key={i} className="adm-diff" style={{ marginBottom: 8 }}>
                  <div className="adm-diff-text"><del>{c.before}</del></div>
                  <div className="adm-diff-text"><ins>{c.after}</ins></div>
                </div>
              ))}
            </>
          )}
          {tree.added.length > 0 && (
            <>
              <p className="label">Додато ({tree.added.length})</p>
              <div className="adm-diff-text">{tree.added.map((a) => <div key={a}><ins>{a}</ins></div>)}</div>
            </>
          )}
          {tree.removed.length > 0 && (
            <>
              <p className="label">Уклоњено ({tree.removed.length})</p>
              <div className="adm-diff-text">{tree.removed.map((r) => <div key={r}><del>{r}</del></div>)}</div>
            </>
          )}
          {tree.moved.length > 0 && (
            <>
              <p className="label">Премештено међу браћом и сестрама ({tree.moved.length})</p>
              <div className="adm-diff-text">{tree.moved.map((m) => <div key={m}>{m}</div>)}</div>
            </>
          )}
          {tree.gone.length > 0 && (
            <div className="adm-note info" style={{ marginTop: 14 }}>
              <b>Ове адресе више неће постојати</b> (промењено име или година рођења). Ако нека страна води на њих, провера изнад то наводи.
              <ul>{tree.gone.map((g) => <li key={g}><a href={g} target="_blank" rel="noopener">{g}</a></li>)}</ul>
            </div>
          )}
        </section>
      )}
      {!register && <section>
        <h2>{house ? "О кући" : "Текст"}</h2>
        {markupOnly && <p className="adm-note info">Речи су исте; промењено је обликовање (подебљано, наслови, цитати) или адресе веза. Погледајте страну на сајту.</p>}
        {wordsChanged ? (
          <div className="adm-diff">
            <div><p className="label">Пре</p><Side parts={parts} keep="-" /></div>
            <div><p className="label">После</p><Side parts={parts} keep="+" /></div>
          </div>
        ) : (
          !markupOnly && <p className="adm-sub">Текст није мењан.</p>
        )}
      </section>}
      {waiting && <Review id={draft.id} blocked={errors.length > 0 || moved} />}
    </main>
  );
}
