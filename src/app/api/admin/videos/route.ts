import { NextResponse } from "next/server";
import { readJson } from "@/server/admin/http";
import { isOurImage, isOurVideo } from "@/server/admin/cloudinary";
import { requireAdmin } from "@/server/admin/session";
import { connectionStatus, createVideo, getSettings, listVideos } from "@/server/admin/store";

export const dynamic = "force-dynamic";

/** The whole library plus which channels are connected. */
export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const [videos, settings] = await Promise.all([listVideos(), getSettings()]);
    return NextResponse.json({ videos, connections: connectionStatus(settings) });
  } catch (error) {
    console.error("[admin] list videos failed", error);
    return NextResponse.json({ error: "Could not load the videos." }, { status: 500 });
  }
}

/** Registers a video the browser has just uploaded to Cloudinary. */
export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const b = await readJson(request);
  const publicId = String(b?.publicId ?? "");
  const videoUrl = String(b?.videoUrl ?? "");
  if (!b || !isOurVideo(publicId, videoUrl)) return NextResponse.json({ error: "That upload is not valid." }, { status: 400 });
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const thumb = String(b.thumbnailUrl ?? "");
  if (thumb && !isOurImage(thumb)) return NextResponse.json({ error: "That thumbnail is not valid." }, { status: 400 });
  const fileName = String(b.fileName ?? "").slice(0, 200);
  try {
    const video = await createVideo({
      title: String(b.title ?? "").trim().slice(0, 100) || fileName.replace(/\.[^.]+$/, ""),
      caption: String(b.caption ?? "").trim().slice(0, 5000),
      customThumbnail: thumb || undefined,
      fileName,
      publicId,
      videoUrl,
      bytes: num(b.bytes),
      duration: num(b.duration),
      width: num(b.width),
      height: num(b.height),
    });
    return NextResponse.json({ video });
  } catch (error) {
    console.error("[admin] create video failed", error);
    return NextResponse.json({ error: "Could not save the video." }, { status: 500 });
  }
}
