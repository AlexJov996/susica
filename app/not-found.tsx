import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { NotFoundBody } from "@/components/page/NotFoundBody";

export const metadata: Metadata = { title: "Ове стране нема" };

// the root not-found renders outside the (novi) layout, so it brings the site's own frame
export default function NotFound() {
  return (
    <div data-theme="film">
      <Nav />
      <main className="relative z-[1]">
        <NotFoundBody />
      </main>
      <Footer />
    </div>
  );
}
