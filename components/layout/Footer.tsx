import Link from "next/link";
import { isEnabled } from "@/lib/content/routes";
import { NAV_ITEMS } from "./Nav";

const MORE = [
  { href: "/ljudi", label: "Људи" },
  { href: "/spomen", label: "Спомен" },
  { href: "/brojevi", label: "Бројеви" },
  { href: "/dokumenti", label: "Документи" },
  { href: "/galerija", label: "Галерија" },
  { href: "/recnik", label: "Речник" },
  { href: "/o-knjigama", label: "О књигама" },
];

export function Footer() {
  const links = [...NAV_ITEMS, ...MORE].filter((i) => isEnabled(i.href));
  const email = process.env.SITE_CONTACT_EMAIL;
  return (
    <footer className="mt-32 grid min-h-[80svh] grid-rows-[auto_1fr_auto_auto] bg-film-surface px-[var(--margin)] pb-5 pt-12">
      <div className="grid grid-cols-2 gap-8 text-base md:grid-cols-4">
        <p className="text-film-muted">
          <b className="block font-medium text-film-ink">Сушица</b>
          Општина Грачаница
          <br />
          Косово и Метохија
        </p>
        {links.length > 0 && (
          <p className="text-film-muted">
            <b className="block font-medium text-film-ink">Сајт</b>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="block no-underline hover:text-film-gold">
                {l.label}
              </Link>
            ))}
          </p>
        )}
        <p className="text-film-muted">
          <b className="block font-medium text-film-ink">Књиге</b>
          Крста Г. Крстић, 1998
          <br />
          Ђорђе и Небојша Јевтић, 2020
        </p>
        <p className="text-film-muted">
          <b className="block font-medium text-film-ink">Фотографије</b>
          Небојша Јевтић, Мирослав Андрејевић, Ђорђе Јевтић
          {email && (
            <>
              <br />
              <a href={`mailto:${email}?subject=${encodeURIComponent("Сушица — фотографија или прича")}`} className="mt-3 inline-block text-film-ink underline">
                Имате фотографију или причу?
              </a>
            </>
          )}
        </p>
      </div>
      <p
        aria-hidden="true"
        className="row-start-3 overflow-hidden whitespace-nowrap font-display text-[23vw] font-medium leading-[0.78] tracking-[-0.05em] text-film-gold"
        data-mark
      >
        Сушица
      </p>
      <p className="row-start-4 mt-5 text-[0.8125rem] text-film-muted">
        Текст и фотографије из књига „Сушица код Грачанице“ (Крстић, 1998) и „Сушица код Грачанице – седам векова опстанка“ (Јевтић, 2020).
      </p>
    </footer>
  );
}
