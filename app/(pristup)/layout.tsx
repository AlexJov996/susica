// The password page stands on its own: no navigation into a site the visitor cannot open yet.
export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="film" className="grid min-h-screen place-items-center px-[var(--margin)]">
      {children}
    </div>
  );
}
