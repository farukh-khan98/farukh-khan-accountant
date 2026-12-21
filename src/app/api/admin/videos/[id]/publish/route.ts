import { NextResponse } from "next/server";
import { readJson } from "@/server/admin/http";
import { publishChannel } from "@/server/admin/publish";
import { requireAdmin } from "@/server/admin/session";
import { getVideoDoc, patchVideo } from "@/server/admin/store";
import { CHANNELS, type Channel } from "@/types/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

/**
 * Publish now, one channel per request (the browser loops over the chosen channels, so each call stays short
 * and the page can show live progress). `first` locks the video; `last` settles its final status.
 */
export async function POST(request: Request, { params }: Ctx) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  const b = (await readJson(request)) as { channel?: string; first?: boolean; last?: boolean } | null;
  const channel = b?.channel as Channel | undefined;
  if (!channel || !(CHANNELS as readonly string[]).includes(channel)) {
    return NextResponse.json({ error: "Unknown channel." }, { status: 400 });
  }
  const doc = await getVideoDoc(id);
  if (!doc) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  if (b?.first && doc.status === "publishing" && Date.now() - Date.parse(doc.claimedAt ?? "") < 30 * 60_000) {
    return NextResponse.json({ error: "This video is already being published." }, { status: 409 });
  }
  try {
    if (b?.first) await patchVideo(id, { status: "publishing", claimedAt: new Date().toISOString() }, ["scheduledAt"]);
    const r = await publishChannel(id, channel, { finalize: Boolean(b?.last) });
    return NextResponse.json({ ok: r.ok, error: "error" in r ? r.error : undefined, video: r.video });
  } catch (error) {
    console.error("[admin] publish failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Publishing failed." }, { status: 500 });
  }
}
