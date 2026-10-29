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
    <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-4 bg-film-bg px-[var(--margin)] py-4 sm:gap-6">
      <Link href="/" className="font-display text-xl font-semibold tracking-tight no-underline sm:text-2xl">
        Сушица
      </Link>
      {items.length > 0 && (
        <nav aria-label="Главна" className="flex gap-3.5 text-[0.9375rem] min-[400px]:gap-5 sm:gap-7 sm:text-base">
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
