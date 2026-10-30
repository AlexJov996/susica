"use client";

import { useState } from "react";
import { saveTreeAction } from "@/app/admin/actions";
import { plural } from "@/lib/tree/build";
import { treeErrors, type Block, type TreePerson } from "@/lib/admin/tree";
import { DescriptionEditor } from "./DescriptionEditor";
import { TreeEditor } from "./TreeEditor";
import { useDraftFlow } from "./useDraftFlow";

type Props = { path: string; description: Block[]; people: TreePerson[]; draftId?: string; doubleNames?: boolean };

/** One house: its description and its tree, with the three steps of the draft flow. */
export function TreeForm({ path, description: initialDescription, people: initialPeople, draftId: initialId, doubleNames }: Props) {
  const [description, setDescription] = useState(initialDescription);
  const [people, setPeople] = useState(initialPeople);
  const flow = useDraftFlow({ initialId, save: () => saveTreeAction(path, { description: JSON.stringify(description), people: JSON.stringify(people) }) });
  const { draftId, result, pending, dirty, setDirty, onSave, onPreview, onSubmit } = flow;
  const errors = treeErrors(people, { doubleNames });
  const blocked = errors.length > 0;

  return (
    <div className="adm-grid">
      <div>
        <section className="df-section" aria-labelledby="o-kuci">
          <h2 id="o-kuci">О кући</h2>
          <DescriptionEditor value={description} onChange={(b) => (setDescription(b), setDirty(true))} />
        </section>
        <section className="df-section" aria-labelledby="stablo">
          <h2 id="stablo">Стабло <small className="adm-sub">({people.length} {plural(people.length, "особа", "особе", "особа")})</small></h2>
          <TreeEditor value={people} onChange={(p) => (setPeople(p), setDirty(true))} />
        </section>
        {blocked && (
          <div className="adm-note err" role="alert" style={{ marginTop: 20 }}>
            <b>Стабло се не може сачувати док се ово не поправи:</b>
            <ul>{errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}</ul>
          </div>
        )}
        {result && <p className={`adm-note ${result.ok ? "ok" : "err"}`} role="status" style={{ marginTop: 20 }}>{result.message}</p>}
        <div className="adm-actions">
          <button type="button" className="adm-btn" disabled={pending || blocked} onClick={onSave}>Сачувај нацрт</button>
          <button type="button" className="adm-btn" disabled={pending || blocked} onClick={onPreview}>👁 Погледај како ће изгледати</button>
          <button type="button" className="adm-btn main" disabled={pending || blocked} onClick={onSubmit}>Пошаљи на одобрење</button>
          {draftId && <button type="button" className="adm-btn danger small" disabled={pending} onClick={() => flow.onDiscard("/admin/stabla")}>Одбаци нацрт</button>}
          <span className="hint">{pending ? "Чува се…" : dirty ? "Има несачуваних измена." : "Сајт се не мења док уредник не одобри."}</span>
        </div>
      </div>
      <aside className="adm-side">
        <h4>Како се уређује стабло</h4>
        <p>Кликните на име да бисте отворили податке особе: име, надимак, године, супружника и белешку.</p>
        <p><b>+ дете</b> додаје дете испод особе. <b>↑ ↓</b> мењају редослед међу браћом и сестрама.</p>
        <p><b>←</b> чини особу братом или сестром њеног родитеља, <b>→</b> дететом особе изнад ње.</p>
        <p>Ако промените име или годину рођења, мења се и адреса особе на сајту; уредник ће видети ако нека страна води на стару.</p>
      </aside>
    </div>
  );
}
