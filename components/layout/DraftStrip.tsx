import { draftMode } from "next/headers";

/** In a draft preview, a strip says the site has not changed and leads out of the preview. */
export async function DraftStrip() {
  if (!(await draftMode()).isEnabled) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-0 z-[60] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-[#a67e34] px-4 py-3 text-center font-[family-name:var(--font-text)] text-[17px] text-[#0c0a08]">
      <b>Преглед нацрта — сајт још није промењен.</b>
      <a href="/api/admin/pregled?izlaz=1" className="underline underline-offset-4">Изађи из прегледа</a>
    </div>
  );
}
