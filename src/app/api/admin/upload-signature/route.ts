import { NextResponse } from "next/server";
import { createUploadSignature } from "@/server/admin/cloudinary";
import { requireAdmin } from "@/server/admin/session";

export const dynamic = "force-dynamic";

/** Gives the browser a signed Cloudinary upload ticket, so big videos go straight to storage. */
export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json(await createUploadSignature());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload is not set up." }, { status: 500 });
  }
}
