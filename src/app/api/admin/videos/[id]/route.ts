import { NextResponse } from "next/server";
import { readJson } from "@/server/admin/http";
import { destroyVideo } from "@/server/admin/cloudinary";
import { requireAdmin } from "@/server/admin/session";
import { deleteFromYouTube } from "@/server/admin/publishers";
import { deleteVideoDoc, getSettings, getVideoDoc, patchVideo } from "@/server/admin/store";
import { CHANNELS, type Channel } from "@/types/admin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Edit text, channels and schedule. `scheduledAt: null` takes it off the schedule. */
export async function PATCH(request: Request, { params }: Ctx) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  const doc = await getVideoDoc(id);
  if (!doc) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  if (doc.status === "publishing") return NextResponse.json({ error: "This video is being published right now." }, { status: 409 });

  const b = await readJson(request);
  if (!b) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const set: Record<string, unknown> = {};
  const unset: string[] = [];
  if (typeof b.title === "string") set.title = b.title.trim().slice(0, 100);
  if (typeof b.caption === "string") set.caption = b.caption.slice(0, 2000);
  if (Array.isArray(b.tags)) {
    set.tags = b.tags.map((t) => String(t).replace(/^#/, "").trim().slice(0, 40)).filter(Boolean).slice(0, 15);
  }
  if (typeof b.youtubeShort === "boolean") set.youtubeShort = b.youtubeShort;
  if (Array.isArray(b.channels)) {
    const channels = [...new Set(b.channels.filter((c): c is Channel => (CHANNELS as readonly string[]).includes(String(c))))];
    set.channels = channels;
  }

  if ("scheduledAt" in b) {
    if (b.scheduledAt === null) {
      unset.push("scheduledAt");
      if (doc.status === "scheduled") set.status = "draft";
    } else {
      const when = new Date(String(b.scheduledAt));
      if (Number.isNaN(when.getTime())) return NextResponse.json({ error: "That date is not valid." }, { status: 400 });
      if (when.getTime() < Date.now() - 60_000) return NextResponse.json({ error: "Pick a time in the future." }, { status: 400 });
      const channels = (set.channels as Channel[] | undefined) ?? doc.channels ?? [];
      if (!channels.length) return NextResponse.json({ error: "Choose at least one channel to post to." }, { status: 400 });
      if (doc.status === "published") return NextResponse.json({ error: "This video is already published." }, { status: 409 });
      set.scheduledAt = when.toISOString();
      set.status = "scheduled";
      set.attempts = 0;
    }
  }

  try {
    return NextResponse.json({ video: await patchVideo(id, set, unset) });
  } catch (error) {
    console.error("[admin] update video failed", error);
    return NextResponse.json({ error: "Could not save the changes." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  const doc = await getVideoDoc(id);
  if (!doc) return NextResponse.json({ ok: true });
  if (doc.status === "publishing") return NextResponse.json({ error: "This video is being published right now." }, { status: 409 });
  try {
    // "Delete everywhere": take the video off YouTube first, and stop if that fails so nothing is left half done.
    if (new URL(request.url).searchParams.get("youtube") === "1") {
      const ytIds = (doc.results ?? []).filter((r) => r.channel === "youtube" && r.status === "posted" && r.remoteId).map((r) => r.remoteId as string);
      if (ytIds.length) {
        const settings = await getSettings(true);
        for (const remoteId of ytIds) {
          const out = await deleteFromYouTube(remoteId, settings);
          if (!out.ok) return NextResponse.json({ error: out.error }, { status: 502 });
        }
      }
    }
    await deleteVideoDoc(id);
    if (doc.publicId) await destroyVideo(doc.publicId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin] delete video failed", error);
    return NextResponse.json({ error: "Could not delete the video." }, { status: 500 });
  }
}
