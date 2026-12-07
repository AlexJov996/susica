import Link from "next/link";
import { isEnabled } from "@/lib/content/routes";
import { FooterMark } from "./FooterMark";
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
    <footer className="mt-32 grid grid-rows-[auto_auto_auto] gap-y-24 bg-film-surface px-[var(--margin)] pb-5 pt-12">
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
          <br />
          Радован С. Милић, 2024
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
      <FooterMark text="Сушица" />
      <p className="-mt-20 max-w-[64ch] text-base text-film-muted">
        Текст и фотографије из књига „Сушица код Грачанице“ (Крстић, 1998), „Сушица код Грачанице – седам векова опстанка“ (Јевтић, 2020) и „Записи о српским породицама из Добротина и Сушице“ (Милић, 2024).
      </p>
    </footer>
  );
}
