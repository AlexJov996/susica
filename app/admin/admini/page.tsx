import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AddAdmin, RemoveAdmin } from "@/components/admin/AdminsForm";
import { requireActor } from "@/lib/admin/guard";
import { users } from "@/lib/admin/store";

export const metadata: Metadata = { title: "Админи" };
export const dynamic = "force-dynamic";

export default async function AdminiPage() {
  const actor = await requireActor();
  if (actor.role !== "OWNER") redirect("/admin/strane");
  const list = await users();
  return (
    <main className="adm-main">
      <h1>Админи</h1>
      <p className="adm-sub">Ко може да мења стране. Измене свих админа објављујете ви.</p>
      <section className="adm-group">
        {list.map((u) => (
          <div key={u.id} className="adm-row">
            <span className="t">{u.name}</span>
            <span className="when">{u.email}</span>
            <span className={`adm-pill ${u.role === "OWNER" ? "wait" : u.active ? "pub" : "ret"}`}>{u.role === "OWNER" ? "Уредник" : u.active ? "Админ" : "Уклоњен"}</span>
            {u.role !== "OWNER" && u.active && <RemoveAdmin id={u.id} name={u.name} />}
          </div>
        ))}
      </section>
      <div className="adm-card">
        <h2 style={{ marginTop: 0 }}>Нови админ</h2>
        <AddAdmin />
      </div>
    </main>
  );
}
