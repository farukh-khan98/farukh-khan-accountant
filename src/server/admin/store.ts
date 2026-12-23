import { createClient, type SanityClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";
import type { AdminSettings, AdminVideo, Channel, ChannelResult, Connections, VideoStatus } from "@/types/admin";
import { CHANNELS } from "@/types/admin";
import { thumbnailUrl } from "./cloudinary";

/**
 * Admin data lives in Sanity under document ids that contain a dot (`admin.settings`, `admin.video.<id>`).
 * Sanity never serves such documents to anonymous visitors (even on a public dataset), only to requests that
 * carry a token, so passwords, social tokens and the video list stay private.
 */
export const SETTINGS_ID = "admin.settings";
export const VIDEO_ID_PREFIX = "admin.video.";

let cached: SanityClient | null = null;

export function sanityWriteClient(): SanityClient {
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!projectId || !token) throw new Error("SANITY_API_WRITE_TOKEN is not set, so the admin cannot read or save data.");
  cached ??= createClient({ projectId, dataset, apiVersion, token, useCdn: false, perspective: "published" });
  return cached;
}

/* ---------------------------------- settings ---------------------------------- */

let settingsCache: { at: number; value: AdminSettings } | null = null;
const SETTINGS_TTL_MS = 10_000;

export function clearSettingsCache(): void {
  settingsCache = null;
}

/** Settings from Sanity, with environment variables filling anything left empty. The login is in login.ts. */
export async function getSettings(fresh = false): Promise<AdminSettings> {
  if (!fresh && settingsCache && Date.now() - settingsCache.at < SETTINGS_TTL_MS) return settingsCache.value;
  let doc: AdminSettings = {};
  try {
    doc = (await sanityWriteClient().getDocument<AdminSettings>(SETTINGS_ID)) ?? {};
  } catch (error) {
    console.error("[admin] could not read admin settings", error);
  }
  const env = process.env;
  const pick = (a: string | undefined, b: string | undefined) => (a?.trim() ? a.trim() : b?.trim() || undefined);
  const value: AdminSettings = {
    ...doc,
    facebookPageId: pick(doc.facebookPageId, env.FB_PAGE_ID),
    facebookPageToken: pick(doc.facebookPageToken, env.FB_PAGE_ACCESS_TOKEN),
    instagramUserId: pick(doc.instagramUserId, env.IG_USER_ID),
    // The Page token also works for the Instagram account linked to that Page, so one key can serve both.
    instagramToken: pick(doc.instagramToken, env.IG_ACCESS_TOKEN) ?? pick(doc.facebookPageToken, env.FB_PAGE_ACCESS_TOKEN),
    youtubeClientId: pick(doc.youtubeClientId, env.GOOGLE_CLIENT_ID),
    youtubeClientSecret: pick(doc.youtubeClientSecret, env.GOOGLE_CLIENT_SECRET),
    youtubeRefreshToken: pick(doc.youtubeRefreshToken, env.GOOGLE_REFRESH_TOKEN),
  };
  settingsCache = { at: Date.now(), value };
  return value;
}

export async function saveYoutubeConnection(refreshToken: string, channel: string): Promise<void> {
  const client = sanityWriteClient();
  await client
    .transaction()
    .createIfNotExists({ _id: SETTINGS_ID, _type: "adminSettings" })
    .patch(SETTINGS_ID, (p) => p.set({ youtubeRefreshToken: refreshToken, youtubeChannel: channel }))
    .commit();
  settingsCache = null;
}

export function connectionStatus(s: AdminSettings): Connections {
  return {
    youtube: {
      connected: Boolean(s.youtubeClientId && s.youtubeClientSecret && s.youtubeRefreshToken),
      label: s.youtubeChannel,
      canConnect: Boolean(s.youtubeClientId && s.youtubeClientSecret),
    },
    instagram: { connected: Boolean(s.instagramUserId && s.instagramToken) },
    facebook: { connected: Boolean(s.facebookPageId && s.facebookPageToken) },
    uploads: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
  };
}

/* ----------------------------------- videos ----------------------------------- */

interface VideoDoc {
  _id: string;
  _rev: string;
  _createdAt: string;
  title?: string;
  caption?: string;
  tags?: string[];
  fileName?: string;
  publicId?: string;
  videoUrl?: string;
  bytes?: number;
  duration?: number;
  width?: number;
  height?: number;
  channels?: Channel[];
  youtubeShort?: boolean;
  customThumbnail?: string;
  status?: VideoStatus;
  scheduledAt?: string;
  publishedAt?: string;
  attempts?: number;
  claimedAt?: string;
  results?: (ChannelResult & { _key?: string })[];
}

export function toVideo(d: VideoDoc): AdminVideo {
  return {
    id: d._id,
    title: d.title ?? "",
    caption: d.caption ?? "",
    tags: d.tags ?? [],
    fileName: d.fileName ?? "",
    publicId: d.publicId ?? "",
    videoUrl: d.videoUrl ?? "",
    thumbnailUrl: d.customThumbnail || (d.publicId ? thumbnailUrl(d.publicId) : ""),
    customThumbnail: Boolean(d.customThumbnail),
    bytes: d.bytes ?? 0,
    duration: d.duration ?? 0,
    width: d.width ?? 0,
    height: d.height ?? 0,
    channels: (d.channels ?? []).filter((c): c is Channel => (CHANNELS as readonly string[]).includes(c)),
    youtubeShort: d.youtubeShort ?? false,
    status: d.status ?? "draft",
    scheduledAt: d.scheduledAt ?? null,
    publishedAt: d.publishedAt ?? null,
    attempts: d.attempts ?? 0,
    results: (d.results ?? []).map(({ channel, status, remoteId, url, error, at }) => ({ channel, status, remoteId, url, error, at })),
    createdAt: d._createdAt,
  };
}

export async function listVideos(): Promise<AdminVideo[]> {
  const docs = await sanityWriteClient().fetch<VideoDoc[]>(`*[_type == "adminVideo"] | order(_createdAt desc)`);
  return docs.map(toVideo);
}

export async function getVideoDoc(id: string): Promise<VideoDoc | null> {
  if (!id.startsWith(VIDEO_ID_PREFIX)) return null;
  return (await sanityWriteClient().getDocument<VideoDoc>(id)) ?? null;
}

export async function createVideo(input: {
  title: string;
  caption?: string;
  customThumbnail?: string;
  fileName: string;
  publicId: string;
  videoUrl: string;
  bytes: number;
  duration: number;
  width: number;
  height: number;
}): Promise<AdminVideo> {
  const doc = await sanityWriteClient().create<Omit<VideoDoc, "_rev" | "_createdAt">>({
    _id: `${VIDEO_ID_PREFIX}${crypto.randomUUID()}`,
    _type: "adminVideo",
    ...input,
    caption: input.caption ?? "",
    customThumbnail: input.customThumbnail || undefined,
    tags: [],
    channels: [...CHANNELS],
    status: "draft",
    attempts: 0,
    results: [],
  } as never);
  return toVideo(doc as VideoDoc);
}

export async function patchVideo(id: string, set: Record<string, unknown>, unset: string[] = []): Promise<AdminVideo> {
  let p = sanityWriteClient().patch(id).set(set);
  if (unset.length) p = p.unset(unset);
  return toVideo((await p.commit()) as unknown as VideoDoc);
}

export async function deleteVideoDoc(id: string): Promise<void> {
  await sanityWriteClient().delete(id);
}

/** Add or replace one channel's result, then recompute the overall status. */
export async function recordChannelResult(
  id: string,
  result: Omit<ChannelResult, "at">,
  opts: { finalize: boolean },
): Promise<AdminVideo> {
  const doc = await getVideoDoc(id);
  if (!doc) throw new Error("Video not found.");
  const entry = { _key: result.channel, ...result, at: new Date().toISOString() };
  const results = [...(doc.results ?? []).filter((r) => r.channel !== result.channel), entry];
  const set: Record<string, unknown> = { results };
  if (opts.finalize) Object.assign(set, finalStatus(doc.channels ?? [], results, doc.attempts ?? 0));
  return patchVideo(id, set);
}

/** Every chosen channel posted => published; otherwise failed (the admin can retry). */
export function finalStatus(channels: Channel[], results: Pick<ChannelResult, "channel" | "status">[], attempts: number) {
  const posted = new Set(results.filter((r) => r.status === "posted").map((r) => r.channel));
  const allDone = channels.length > 0 && channels.every((c) => posted.has(c));
  if (allDone) return { status: "published" as const, publishedAt: new Date().toISOString(), attempts };
  return { status: "failed" as const, attempts };
}

/** Atomically move a due scheduled video to "publishing"; false if another run already took it. */
export async function claimVideo(doc: { _id: string; _rev: string }): Promise<boolean> {
  try {
    await sanityWriteClient()
      .patch(doc._id, { ifRevisionID: doc._rev })
      .set({ status: "publishing", claimedAt: new Date().toISOString() })
      .commit();
    return true;
  } catch (error) {
    console.error("[admin] could not claim video", doc._id, error);
    return false;
  }
}

/** Scheduled videos whose time has come, plus runs that were claimed but never finished (stuck > 30 min). */
export async function dueVideos(limit = 3): Promise<VideoDoc[]> {
  const now = new Date().toISOString();
  const stale = new Date(Date.now() - 30 * 60_000).toISOString();
  return sanityWriteClient().fetch<VideoDoc[]>(
    `*[_type == "adminVideo" && defined(scheduledAt) && scheduledAt <= $now &&
        (status == "scheduled" || (status == "publishing" && claimedAt < $stale))]
      | order(scheduledAt asc)[0...$limit]`,
    { now, stale, limit },
  );
}

export type { VideoDoc };
