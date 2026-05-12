import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-bark/10 bg-sepia-light/50">
      <div className="container-wide py-12 grid gap-8 md:grid-cols-3">
        <div>
          <h3 className="font-serif text-lg mb-2">Сушица</h3>
          <p className="text-sm text-bark/70 leading-relaxed">
            Дигитална хроника села код Грачанице, на Косову и Метохији.
          </p>
        </div>
        <div>
          <h3 className="font-serif text-lg mb-2">Извор</h3>
          <p className="text-sm text-bark/70 leading-relaxed">
            <em>Сушица код Грачанице</em>, Крста Г. Крстић.
            <br />
            Библиотека „Хроника Села" бр. 98, Београд 1998.
          </p>
        </div>
        <div>
          <h3 className="font-serif text-lg mb-2">Странице</h3>
          <ul className="text-sm text-bark/70 space-y-1">
            <li><Link href="/o-selu" className="hover:text-bark">О селу</Link></li>
            <li><Link href="/istorija" className="hover:text-bark">Историја</Link></li>
            <li><Link href="/porodice" className="hover:text-bark">Породице</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-bark/10">
        <div className="container-wide py-4 text-xs text-bark/50 text-center font-sans">
          © {new Date().getFullYear()} · Сачињено са поштовањем према селу и његовим житељима.
        </div>
      </div>
    </footer>
  );
}
