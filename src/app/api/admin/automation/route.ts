import { NextResponse } from "next/server";
import { readJson } from "@/server/admin/http";
import { requireAdmin } from "@/server/admin/session";
import { getVideoDoc, patchVideo } from "@/server/admin/store";
import { CHANNELS, type Channel } from "@/types/admin";

export const dynamic = "force-dynamic";

const HOUR = 3_600_000;

/**
 * Automation: spread chosen videos over time. Video 1 goes at `start`, video 2 one interval later, and so on,
 * each to the chosen channels. The cron job then posts them one by one as they fall due.
 */
export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const b = await readJson(request);
  const ids = Array.isArray(b?.videoIds) ? [...new Set(b.videoIds.map(String))] : [];
  const channels = (Array.isArray(b?.channels) ? b.channels : []).filter((c): c is Channel => (CHANNELS as readonly string[]).includes(String(c)));
  const youtubeShort = b?.youtubeShort === true;
  const start = new Date(String(b?.start ?? ""));
  const everyHours = Number(b?.everyHours);

  if (!ids.length || ids.length > 100) return NextResponse.json({ error: "Choose between 1 and 100 videos." }, { status: 400 });
  if (!channels.length) return NextResponse.json({ error: "Choose at least one platform." }, { status: 400 });
  if (Number.isNaN(start.getTime()) || start.getTime() < Date.now() - 60_000) {
    return NextResponse.json({ error: "Pick a start time in the future." }, { status: 400 });
  }
  if (!Number.isFinite(everyHours) || everyHours < 1 || everyHours > 24 * 90) {
    return NextResponse.json({ error: "Choose how often to post (1 hour to 90 days)." }, { status: 400 });
  }

  // Check everything first so a bad video never leaves the plan half applied.
  const docs = await Promise.all(ids.map((id) => getVideoDoc(id)));
  const bad = docs.findIndex((d) => !d || d.status === "published" || d.status === "publishing");
  if (bad !== -1) return NextResponse.json({ error: "One of the videos is missing, already published or being published." }, { status: 409 });

  try {
    const videos = [];
    for (const [i, id] of ids.entries()) {
      const when = new Date(start.getTime() + i * everyHours * HOUR).toISOString();
      videos.push(await patchVideo(id, { channels, youtubeShort, scheduledAt: when, status: "scheduled", attempts: 0 }));
    }
    return NextResponse.json({ videos });
  } catch (error) {
    console.error("[admin] automation failed", error);
    return NextResponse.json({ error: "Could not save the plan. Some videos may have been scheduled; check the Schedule tab." }, { status: 500 });
  }
}
