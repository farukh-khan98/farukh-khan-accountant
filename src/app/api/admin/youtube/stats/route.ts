import { NextResponse } from "next/server";
import { youTubeStats } from "@/server/admin/publishers";
import { requireAdmin } from "@/server/admin/session";
import { getSettings, listVideos } from "@/server/admin/store";

export const dynamic = "force-dynamic";

/** Views and likes for every video this studio has posted to YouTube. */
export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const [videos, settings] = await Promise.all([listVideos(), getSettings()]);
    const ids = videos.flatMap((v) => v.results.filter((r) => r.channel === "youtube" && r.status === "posted" && r.remoteId).map((r) => r.remoteId!));
    const result = await youTubeStats(ids, settings);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 502 });
    return NextResponse.json({ stats: result.stats });
  } catch (error) {
    console.error("[admin] YouTube stats failed", error);
    return NextResponse.json({ error: "Could not load views and likes." }, { status: 500 });
  }
}
