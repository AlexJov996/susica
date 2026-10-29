import Link from "next/link";
import type { PageRef } from "@/lib/links/backlinks";

const LABEL: Record<string, string> = { letopis: "Летопис", atar: "Атар", crkva: "Црква", zivot: "Живот", ljudi: "Људи", spomen: "Спомен", dokumenti: "Документи", brojevi: "Бројеви" };

export function MentionedIn({ refs }: { refs: PageRef[] }) {
  if (refs.length === 0) return null;
  return (
    <section aria-labelledby="pominje" className="mt-16 max-w-[64ch]">
      <h2 id="pominje" className="text-2xl">Помиње се у</h2>
      <ul className="mt-4 space-y-2">
        {refs.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">{r.title}</Link>
            <span className="meta"> · {LABEL[r.collection] ?? r.collection}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
