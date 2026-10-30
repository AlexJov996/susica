"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin/strane", label: "Стране" },
  { href: "/admin/stabla", label: "Стабла" },
  { href: "/admin/slike", label: "Слике" },
  { href: "/admin/moje", label: "Моје измене" },
];
const OWNER_LINKS = [
  { href: "/admin/zahtevi", label: "Захтеви" },
  { href: "/admin/admini", label: "Админи" },
];

export function AdminBar({ name, owner, waiting }: { name: string; owner: boolean; waiting: number }) {
  const path = usePathname();
  const links = owner ? [...LINKS, ...OWNER_LINKS] : LINKS;
  return (
    <nav className="adm-bar" aria-label="Админ">
      <Link className="logo" href="/admin/strane">Сушица</Link>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}>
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
