import { NextResponse } from "next/server";
import { publishDueVideos } from "@/server/admin/publish";
import { safeEqual } from "@/server/admin/session";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Called by the Cloudflare cron trigger (worker.ts) every few minutes: posts scheduled videos that are due. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!secret || !safeEqual(given, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await publishDueVideos()) });
  } catch (error) {
    console.error("[cron/publish] failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "failed" }, { status: 500 });
  }
}
