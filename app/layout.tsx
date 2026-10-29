import type { Metadata } from "next";
import { SITE_IMAGE, SITE_URL } from "@/lib/content/meta";
import { Cormorant_Garamond, Inter, Onest, Playfair_Display } from "next/font/google";
import "./globals.css";

// Old site (app/(staro)) fonts.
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

// New site (app/(novi)) fonts. Both carry the basic Cyrillic subset.
const display = Playfair_Display({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600"],
  variable: "--font-display",
  display: "swap",
});

const text = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500"],
  variable: "--font-text",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Сушица — седам векова једног села",
    template: "%s · Сушица",
  },
  description:
    "Сушица код Грачанице: летопис од 1321. до данас, породичне лозе, атар и црква Светог Димитрија, по књигама Крсте Г. Крстића (1998) и Ђорђа и Небојше Јевтића (2020).",
  openGraph: {
    title: "Сушица — седам векова једног села",
    description: "Летопис, лозе и атар села Сушица код Грачанице.",
    locale: "sr_RS",
    type: "website",
    images: [SITE_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [SITE_IMAGE] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="sr-Cyrl"
      className={`${serif.variable} ${sans.variable} ${display.variable} ${text.variable}`}
    >
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
