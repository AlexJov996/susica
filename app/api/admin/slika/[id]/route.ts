import { NextResponse, type NextRequest } from "next/server";
import { currentActor } from "@/lib/admin/auth";
import { canPreview } from "@/lib/admin/rules";
import { getDraftImage } from "@/lib/admin/store";

/** A draft's picture, for its author and the owner only; anyone else gets nothing (not even that it exists). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const [actor, img] = await Promise.all([currentActor(), getDraftImage((await params).id)]);
  if (!actor || !img || !canPreview(actor, img.draft)) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(img.data), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" } });
}
