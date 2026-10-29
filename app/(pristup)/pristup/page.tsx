import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Сушица — у изградњи",
  robots: { index: false, follow: false },
};

interface SearchParams {
  searchParams: Promise<{ error?: string; from?: string }>;
}

export default async function PristupPage({ searchParams }: SearchParams) {
  const params = await searchParams;
  const hasError = params.error === "1";

  return (
    <main className="w-full max-w-md py-24 text-center">
      <h1 className="text-[clamp(3.5rem,10vw,6rem)]">Сушица</h1>
      <p className="mt-6 text-[1.25rem] leading-[1.45]">
        Сајт је у изградњи.
        <br />
        Унесите шифру за приступ.
      </p>
      <form action="/api/auth/login" method="POST" className="mt-12 flex flex-col gap-4">
        <input type="hidden" name="from" value={params.from ?? "/"} />
        <label htmlFor="sifra" className="sr-only">Шифра</label>
        <input
          id="sifra"
          type="password"
          name="password"
          autoFocus
          autoComplete="current-password"
          placeholder="Шифра"
          className="min-h-12 w-full rounded-full border-0 bg-film-surface px-5 text-center text-lg text-film-ink placeholder:text-[#8a8178]"
        />
        {hasError && <p className="text-base text-[#e7a48f]">Погрешна шифра. Покушајте поново.</p>}
        <button type="submit" className="min-h-12 rounded-full bg-film-gold px-8 text-base text-film-bg transition-[filter] hover:brightness-110 active:scale-[.98]">
          Уђи
        </button>
      </form>
    </main>
  );
}
