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
    <div className="min-h-screen flex items-center justify-center bg-sepia-light grain px-6">
      <div className="w-full max-w-md text-center">
        <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
          Хроника села
        </p>
        <h1 className="font-serif text-5xl md:text-6xl text-bark mb-6 leading-tight">
          Сушица
        </h1>
        <p className="font-serif italic text-lg text-bark/70 mb-12 leading-relaxed">
          Сајт је у изградњи.
          <br />
          Унесите шифру за приступ.
        </p>

        <form
          action="/api/auth/login"
          method="POST"
          className="flex flex-col gap-4"
        >
          <input type="hidden" name="from" value={params.from ?? "/"} />
          <input
            type="password"
            name="password"
            autoFocus
            autoComplete="current-password"
            placeholder="Шифра"
            className="w-full px-4 py-3 bg-sepia-light/60 border border-bark/20 focus:border-bark/60 focus:outline-none font-serif text-lg text-bark text-center placeholder:text-bark/40"
          />
          {hasError && (
            <p className="font-sans text-sm text-ember">
              Погрешна шифра. Покушај поново.
            </p>
          )}
          <button
            type="submit"
            className="px-8 py-3 bg-bark text-sepia-light font-sans text-sm uppercase tracking-wider hover:bg-bark-light transition-colors"
          >
            Уђи
          </button>
        </form>

        <p className="mt-12 font-sans text-xs text-bark/40">
          © Хроника села Сушица
        </p>
      </div>
    </div>
  );
}
