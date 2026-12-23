import { NextResponse } from "next/server";
import { checkConnection } from "@/server/admin/checkConnection";
import { readJson } from "@/server/admin/http";
import { requireAdmin } from "@/server/admin/session";
import { connectionStatus, getSettings } from "@/server/admin/store";
import { CHANNELS, type Channel } from "@/types/admin";

export const dynamic = "force-dynamic";

/** "Check connection" in the Platforms tab: tries one platform's keys, posts nothing. */
export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const channel = (await readJson(request))?.channel as Channel;
  if (!(CHANNELS as readonly string[]).includes(channel)) return NextResponse.json({ error: "Unknown channel." }, { status: 400 });
  try {
    const settings = await getSettings(true); // keys changed in Sanity a moment ago count at once
    return NextResponse.json({ check: await checkConnection(channel, settings), connections: connectionStatus(settings) });
  } catch (error) {
    console.error("[admin] connection check failed", error);
    return NextResponse.json({ error: "The check could not run. Try again in a minute." }, { status: 502 });
  }
}
