"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin/strane", label: "Стране" },
  { href: "/admin/stabla", label: "Стабла" },
  { href: "/admin/mapa", label: "Мапа атара" },
  { href: "/admin/slike", label: "Слике" },
  { href: "/admin/moje", label: "Моје измене" },
];
const OWNER_LINKS = [
  { href: "/admin/zahtevi", label: "Захтеви" },
  { href: "/admin/admini", label: "Админи" },
];

/** The menu item a path belongs to: a house's editor sits under /admin/strane but belongs to „Стабла“. */
const current = (path: string) => (path.startsWith("/admin/strane/families/") ? "/admin/stabla" : [...LINKS, ...OWNER_LINKS].find((l) => path.startsWith(l.href))?.href);

export function AdminBar({ name, owner, waiting }: { name: string; owner: boolean; waiting: number }) {
  const path = usePathname();
  const links = owner ? [...LINKS, ...OWNER_LINKS] : LINKS;
  return (
    <nav className="adm-bar" aria-label="Админ">
      <Link className="logo" href="/admin/strane">Сушица</Link>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={current(path) === l.href ? "page" : undefined}>
          {l.label}
          {l.href === "/admin/zahtevi" && waiting > 0 && <span className="adm-count"> {waiting}</span>}
        </Link>
      ))}
      <span className="who">
        <a href="/" target="_blank" rel="noopener">Сајт ↗</a>
        {name}
        <form action="/api/admin/odjava" method="POST">
          <button type="submit">Одјава</button>
        </form>
      </span>
    </nav>
  );
}
