import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Админ", template: "%s · Админ Сушице" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
