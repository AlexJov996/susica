import type { Metadata } from "next";
import { LOGIN_ANSWER } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Пријава" };

type Props = { searchParams: Promise<{ poslato?: string; greska?: string }> };

export default async function PrijavaPage({ searchParams }: Props) {
  const { poslato, greska } = await searchParams;
  return (
    <main className="adm-main narrow">
      <div className="adm-card">
        <h1>Админ Сушице</h1>
        <p className="adm-sub">Упишите своју адресу е-поште. Послаћемо вам везу за пријаву, без лозинке.</p>
        {poslato && <p className="adm-note ok" role="status">{LOGIN_ANSWER}</p>}
        {greska && <p className="adm-note err" role="alert">Веза за пријаву је истекла или је већ искоришћена. Затражите нову.</p>}
        <form action="/api/admin/prijava" method="POST">
          <label htmlFor="email">Е-пошта</label>
          <input id="email" className="adm-field" type="email" name="email" required autoComplete="email" inputMode="email" placeholder="ime@primer.rs" />
          <div className="adm-actions">
            <button className="adm-btn main" type="submit">Пошаљи ми везу</button>
          </div>
        </form>
      </div>
    </main>
  );
}
