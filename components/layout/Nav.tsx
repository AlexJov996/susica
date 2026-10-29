import Link from "next/link";
import { isEnabled } from "@/lib/content/routes";

export const NAV_ITEMS = [
  { href: "/letopis", label: "Летопис" },
  { href: "/loze", label: "Лозе" },
  { href: "/atar", label: "Атар" },
  { href: "/crkva", label: "Црква" },
  { href: "/zivot", label: "Живот" },
];

export function Nav() {
  const items = NAV_ITEMS.filter((i) => isEnabled(i.href));
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-film-bg px-[var(--margin)] py-3 sm:flex-nowrap sm:gap-6 sm:py-4">
      <Link href="/" className="font-display text-xl font-semibold tracking-tight no-underline sm:text-2xl">
        Сушица
      </Link>
      {items.length > 0 && (
        <nav aria-label="Главна" className="flex w-full justify-between text-[0.9375rem] sm:w-auto sm:justify-start sm:gap-7 sm:text-base">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="no-underline transition-colors hover:text-film-gold">
              {i.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
