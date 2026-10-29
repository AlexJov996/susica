export function Sources({ sources }: { sources: string[] }) {
  return (
    <section aria-labelledby="izvor" className="mt-16 max-w-[64ch]">
      <h2 id="izvor" className="!font-text text-base font-medium text-film-muted">Извор</h2>
      <ul className="meta mt-2 space-y-1">
        {sources.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  );
}
