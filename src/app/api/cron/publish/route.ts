import { NextResponse } from "next/server";
import { getLogin, protectTypedPassword } from "@/server/admin/login";
import { publishDueVideos } from "@/server/admin/publish";
import { safeEqual } from "@/server/admin/crypto";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Called by the Cloudflare cron trigger (worker.ts) every few minutes: posts scheduled videos that are due. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!secret || !safeEqual(given, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await protectTypedPassword(await getLogin(true)); // a password just typed in Sanity does not stay readable there
  } catch (error) {
    console.error("[cron/publish] could not check the admin login", error);
  }
  try {
    return NextResponse.json({ ok: true, ...(await publishDueVideos()) });
  } catch (error) {
    console.error("[cron/publish] failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "failed" }, { status: 500 });
  }
}
