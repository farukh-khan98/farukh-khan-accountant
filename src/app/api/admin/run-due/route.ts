import { NextResponse } from "next/server";
import { publishDueVideos } from "@/server/admin/publish";
import { requireAdmin } from "@/server/admin/session";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Posts scheduled videos that are due. The admin page calls this while it is open, so scheduling also works
 * where the cron trigger is not running (local development, or before the Worker's cron is set up).
 * Each video is claimed before it posts, so this never doubles up with the cron job.
 */
export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json({ ok: true, ...(await publishDueVideos()) });
  } catch (error) {
    console.error("[admin] run-due failed", error);
    return NextResponse.json({ error: "Could not run due posts." }, { status: 500 });
  }
}
