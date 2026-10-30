"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addAdminAction, deactivateAdminAction, type Result } from "@/app/admin/actions";

export function AddAdmin() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addAdminAction(name, email);
          setResult(r);
          if (r.ok) (setName(""), setEmail(""), router.refresh());
        });
      }}
    >
      <label htmlFor="ime">Име и презиме</label>
      <input id="ime" className="adm-field" value={name} onChange={(e) => setName(e.target.value)} required />
      <label htmlFor="mejl">Е-пошта</label>
      <input id="mejl" className="adm-field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      {result && <p className={`adm-note ${result.ok ? "ok" : "err"}`} role="status" style={{ marginTop: 16 }}>{result.message}</p>}
      <div className="adm-actions">
        <button className="adm-btn main" type="submit" disabled={pending}>Додај админа</button>
        <span className="hint">Нови админ добија мејл са упутством за пријаву.</span>
      </div>
    </form>
  );
}

export function RemoveAdmin({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="adm-btn small danger"
      disabled={pending}
      onClick={() => confirm(`Уклонити ${name}? Пријава му одмах престаје да важи; нацрти остају.`) && start(async () => {
        const r = await deactivateAdminAction(id);
        if (r.ok) router.refresh();
        else alert(r.message);
      })}
    >
      Уклони
    </button>
  );
}
