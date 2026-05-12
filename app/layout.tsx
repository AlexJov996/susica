import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SiteFooter } from "@/components/ui/SiteFooter";

const serif = Cormorant_Garamond({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Inter({
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Сушица — Хроника села код Грачанице",
    template: "%s · Сушица",
  },
  description:
    "Дигитална хроника села Сушица код Грачанице — историја, демографија и породичне лозе по монографији Крсте Г. Крстића (Београд, 1998).",
  openGraph: {
    title: "Сушица — Хроника села",
    description: "Историја, породице и наслеђе села Сушица код Грачанице.",
    locale: "sr_RS",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sr-Cyrl" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
