"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Почетна" },
  { href: "/o-selu", label: "О селу" },
  { href: "/istorija", label: "Историја" },
  { href: "/monografija", label: "Монографија" },
  { href: "/porodice", label: "Породице" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-sepia-light/85 border-b border-bark/10">
      <div className="container-wide flex items-center justify-between py-4">
        <Link
          href="/"
          className="font-serif text-xl md:text-2xl font-semibold tracking-tight text-bark hover:text-bark-light transition-colors"
        >
          Сушица
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-sans text-sm uppercase tracking-wider text-bark/70 hover:text-bark transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          className="md:hidden p-2 -mr-2 text-bark"
          onClick={() => setOpen(!open)}
          aria-label="Мени"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <nav className="md:hidden border-t border-bark/10 bg-sepia-light">
          <div className="container-wide py-4 flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="font-sans text-base uppercase tracking-wider text-bark/80 py-2"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
