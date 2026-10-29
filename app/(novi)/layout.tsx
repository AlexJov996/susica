import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { Grain } from "@/components/layout/Grain";

export default function NewSiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="film">
      <Nav />
      <main className="relative z-[1]">{children}</main>
      <div className="relative z-[1]">
        <Footer />
      </div>
      <Grain />
    </div>
  );
}
