import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DiscardButton } from "@/components/admin/DiscardButton";
import { PageForm } from "@/components/admin/PageForm";
import { TreeForm } from "@/components/admin/TreeForm";
import { doubleNamesOf, readHouse } from "@/lib/admin/tree";
import { adminPlaces } from "@/lib/admin/atar";
import { toDoc } from "@/lib/admin/doc";
import { blobSha, EDITABLE, splitFile } from "@/lib/admin/file";
import { requireActor, when } from "@/lib/admin/guard";
import { editableFiles } from "@/lib/admin/pages";
import { canPreview, lockedFor } from "@/lib/admin/rules";
import { draftImages, openDraftFor } from "@/lib/admin/store";
import { loadPhotos } from "@/lib/content/photos";
import { readValues, specsFor } from "@/lib/admin/schema";
import { parse } from "yaml";

type Props = { params: Promise<{ path: string[] }> };

export const dynamic = "force-dynamic";

const pathOf = async (params: Props["params"]) => `wiki/${(await params).path.map(decodeURIComponent).join("/")}`.normalize("NFC");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = await pathOf(params);
  const file = (await editableFiles()).find((f) => f.path === path);
  return { title: file ? `Измена: ${file.title}` : "Измена" };
}

export default async function IzmenaPage({ params }: Props) {
  const actor = await requireActor();
  const path = await pathOf(params);
  if (path === "wiki/photos.md") redirect("/admin/slike");
  if (!EDITABLE(path)) notFound();
  const file = (await editableFiles()).find((f) => f.path === path);
  if (!file) notFound();
  const disk = await readFile(join(process.cwd(), path), "utf-8");
  const open = await openDraftFor(path);
  const house = path.startsWith("wiki/families/");
  const locked = open && lockedFor(actor, { authorId: open.authorId, authorName: open.author.name, status: open.status });

  const head = (
    <>
      <p className="adm-crumb">{house ? <Link href="/admin/stabla">Стабла</Link> : <><Link href="/admin/strane">Стране</Link> › {file.section}</>}</p>
      <h1>{file.title}</h1>
    </>
  );

  if (locked) {
    return (
      <main className="adm-main">
        {head}
        <p className="adm-note info">🔒 {locked} ({when(open.updatedAt)}). Страна се не може мењати док се тај нацрт не реши.</p>
        <div className="adm-actions" style={{ borderTop: 0 }}>
          {canPreview(actor, open) && <a className="adm-btn" href={`/api/admin/pregled?d=${open.id}`} target="_blank" rel="noopener">👁 Погледај нацрт</a>}
          {actor.role === "OWNER" && open.status === "WAITING" && <Link className="adm-btn main" href={`/admin/zahtevi/${open.id}`}>Отвори захтев</Link>}
          {actor.role === "OWNER" && <DiscardButton id={open.id} />}
        </div>
      </main>
    );
  }

  const own = open && open.authorId === actor.id ? open : null;
  const notices = (
    <>
      <p className="adm-sub">{own ? `Ваш нацрт · сачувано ${when(own.updatedAt)}` : "Објављена верзија · измене се чувају као нацрт"}</p>
      {own && own.baseSha !== blobSha(disk) && (
        <p className="adm-note info">Објављена страна се променила откад сте почели нацрт. Када сачувате, ваша измена ће бити пренета на нову верзију.</p>
      )}
      {own?.status === "RETURNED" && (
        <div className="adm-note ret">
          <b>Уредник је вратио измену{own.comment ? ":" : "."}</b>
          {own.comment && <p style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{own.comment}</p>}
          <p style={{ margin: "6px 0 0" }}>Поправите шта треба и пошаљите поново.</p>
        </div>
      )}
    </>
  );
  if (house) {
    const { description, people } = readHouse(own?.content ?? disk);
    return (
      <main className="adm-main">
        {head}
        {notices}
        <TreeForm path={path} description={description} people={people} draftId={own?.id} doubleNames={doubleNamesOf(own?.content ?? disk)} />
      </main>
    );
  }

  const { fields, body } = splitFile(own?.content ?? disk);
  const own_images = own ? await draftImages(own.id) : [];
  const captions = { ...Object.fromEntries([...(await loadPhotos())].map(([f, m]) => [f, m.caption])), ...Object.fromEntries(own_images.map((i) => [i.file, i.caption])) };
  const srcs = Object.fromEntries(own_images.map((i) => [i.file, `/api/admin/slika/${i.id}`]));
  const front = (parse(/^---\n([\s\S]*?)\n---/.exec(own?.content ?? disk)?.[1] ?? "") ?? {}) as Record<string, unknown>;
  const specs = specsFor(path, front);
  const heroAllowed = /^wiki\/(letopis|atar|crkva|zivot|ljudi)\/[^_/][^/]*\.md$/.test(path) || path === "wiki/crkva/_crkva.md";
  // a place of the land: its position is picked on the sketch, among the others
  const map = specs.some((x) => x.kind === "coords") ? { title: fields.title ?? file.title, others: (await adminPlaces()).filter((p) => p.path !== path) } : undefined;
  return (
    <main className="adm-main">
      {head}
      {notices}
      <PageForm map={map} path={path} fields={fields} doc={toDoc(body)} draftId={own?.id} captions={captions} srcs={srcs} heroAllowed={heroAllowed} specs={specs} values={readValues(specs, front)} />
    </main>
  );
}
