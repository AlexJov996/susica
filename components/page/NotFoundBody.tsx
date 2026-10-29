import Link from "next/link";

const WAYS = [
  { href: "/", label: "Почетна" },
  { href: "/letopis", label: "Летопис" },
  { href: "/loze", label: "Лозе" },
  { href: "/atar", label: "Атар" },
];

/** What an address that leads nowhere shows: a plain sentence and the ways back in. */
export function NotFoundBody() {
  return (
    <div className="px-[var(--margin)] pb-32 pt-32 md:pt-40">
      <p className="nums font-display text-[clamp(4rem,12vw,10rem)] leading-[0.9] text-film-gold">404</p>
      <h1 className="mt-4 max-w-[18ch] text-[clamp(2.5rem,5.5vw,4.75rem)]">Ове стране нема</h1>
      <p className="mt-6 max-w-[48ch] text-[1.25rem] leading-[1.45]">Адреса можда води на страну старог сајта или је погрешно укуцана. Одавде се стиже свуда:</p>
      <ul className="mt-10 flex flex-wrap gap-2">
        {WAYS.map((w) => (
          <li key={w.href}>
            <Link href={w.href} className="inline-block rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">
              {w.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
