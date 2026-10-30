import type { Metadata } from "next";
import { AdminBar } from "@/components/admin/AdminBar";
import { currentActor } from "@/lib/admin/auth";
import { listDrafts } from "@/lib/admin/store";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Админ", template: "%s · Админ Сушице" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await currentActor();
  const waiting = actor?.role === "OWNER" ? (await listDrafts({ status: ["WAITING"] })).length : 0;
  return (
    <div className="adm">
      {actor && <AdminBar name={actor.name} owner={actor.role === "OWNER"} waiting={waiting} />}
      {children}
    </div>
  );
}
