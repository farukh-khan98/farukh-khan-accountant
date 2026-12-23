import type { AdminSettings, Channel } from "@/types/admin";
import { GRAPH, graphError } from "./meta";
import { prepareSocialVideo, socialVideoUrl, youtubeThumbnailUrl } from "./cloudinary";
import type { VideoDoc } from "./store";

/** Result of one post attempt. `notConnected` means the keys are missing (nothing was tried). */
export interface PostOutcome {
  ok: boolean;
  remoteId?: string;
  url?: string;
  error?: string;
  notConnected?: boolean;
}


const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function hashtags(video: VideoDoc, settings: AdminSettings): string {
  const own = (video.tags ?? []).map((t) => `#${t.replace(/^#/, "").replace(/\s+/g, "")}`);
  const defaults = (settings.defaultHashtags ?? "").split(/\s+/).filter(Boolean);
  return [...new Set([...own, ...defaults])].join(" ");
}

/** Caption text plus hashtags (Instagram allows 2,200 characters). */
function captionFor(video: VideoDoc, settings: AdminSettings, max: number): string {
  const body = [video.caption?.trim() || video.title?.trim() || "", hashtags(video, settings)].filter(Boolean).join("\n\n");
  return cut(body, max);
}

async function errorText(res: Response): Promise<string> {
  return (await res.text().catch(() => "")).slice(0, 220);
}

/* --------------------------------- YouTube --------------------------------- */

const YT_CHUNK = 16 * 1024 * 1024; // multiple of 256 KB, as the resumable upload needs

export async function postToYouTube(video: VideoDoc, s: AdminSettings): Promise<PostOutcome> {
  if (!s.youtubeClientId || !s.youtubeClientSecret || !s.youtubeRefreshToken) return { ok: false, notConnected: true };

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: s.youtubeClientId,
      client_secret: s.youtubeClientSecret,
      refresh_token: s.youtubeRefreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!tokenRes.ok) return { ok: false, error: `YouTube sign-in failed (${tokenRes.status}): ${await errorText(tokenRes)}. Reconnect YouTube.` };
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return { ok: false, error: "YouTube returned no access token. Reconnect YouTube." };

  // A Short is a vertical or square video up to 3 minutes; #Shorts in the description marks it.
  const short = video.youtubeShort === true;
  const description = cut([captionFor(video, s, 4800), short ? "#Shorts" : ""].filter(Boolean).join("\n\n"), 5000);

  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": "video/*",
    },
    body: JSON.stringify({
      snippet: {
        title: cut(video.title || video.fileName || "Video", 100),
        description,
        tags: (video.tags ?? []).slice(0, 15),
        categoryId: "27",
      },
      status: { privacyStatus: s.youtubePrivacy ?? "public", selfDeclaredMadeForKids: false },
    }),
  });
  if (!init.ok) return { ok: false, error: `YouTube upload could not start (${init.status}): ${await errorText(init)}` };
  const uploadUrl = init.headers.get("location");
  if (!uploadUrl) return { ok: false, error: "YouTube gave no upload address." };

  // Copy the file across in chunks so memory stays small, whatever the video size.
  // The length is taken from the bytes actually received, never from a reported size.
  for (let start = 0; ; ) {
    const part = await fetch(video.videoUrl!, { headers: { Range: `bytes=${start}-${start + YT_CHUNK - 1}` } });
    if (part.status === 416 && start > 0) {
      const fin = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Length": "0", "Content-Range": `bytes */${start}` } });
      return finishYouTube(fin, short, video, accessToken);
    }
    if (!part.ok) return { ok: false, error: `Could not read the video from storage (${part.status}).` };
    if (start === 0 && part.status === 200 && Number(part.headers.get("content-length") ?? 0) > YT_CHUNK) {
      return { ok: false, error: "Storage ignored the range request for a large video." };
    }
    const chunk = await part.arrayBuffer();
    if (!chunk.byteLength) return { ok: false, error: "The video file in storage is empty." };
    const end = start + chunk.byteLength - 1;
    const last = chunk.byteLength < YT_CHUNK;
    const put = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Length": String(chunk.byteLength), "Content-Range": `bytes ${start}-${end}/${last ? end + 1 : "*"}` },
      body: chunk,
    });
    if (last) return finishYouTube(put, short, video, accessToken);
    if (put.status !== 308) return { ok: false, error: `YouTube upload stopped (${put.status}): ${await errorText(put)}` };
    await put.arrayBuffer();
    start = end + 1;
  }
}

async function finishYouTube(put: Response, short: boolean, video: VideoDoc, accessToken: string): Promise<PostOutcome> {
  if (!put.ok) return { ok: false, error: `YouTube upload failed (${put.status}): ${await errorText(put)}` };
  const done = (await put.json()) as { id?: string };
  if (!done.id) return { ok: false, error: "YouTube accepted the upload but returned no video id." };
  await setYouTubeThumbnail(done.id, video, accessToken);
  return { ok: true, remoteId: done.id, url: `https://www.youtube.com/${short ? "shorts/" : "watch?v="}${done.id}` };
}

/** Applies the thumbnail chosen at upload. A failure here never fails the post (YouTube needs a verified channel for custom thumbnails). */
async function setYouTubeThumbnail(videoId: string, video: VideoDoc, accessToken: string): Promise<void> {
  if (!video.customThumbnail) return;
  try {
    const img = await fetch(youtubeThumbnailUrl(video.customThumbnail));
    if (!img.ok) return console.error("[admin] thumbnail download failed", img.status);
    const res = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "image/jpeg" },
      body: await img.arrayBuffer(),
    });
    if (!res.ok) console.error("[admin] YouTube thumbnail not set", res.status, (await errorText(res)).slice(0, 200));
  } catch (error) {
    console.error("[admin] YouTube thumbnail failed", error);
  }
}

/** Removes a video we posted from the YouTube channel. Needs the "manage your YouTube account" permission. */
export async function deleteFromYouTube(remoteId: string, s: AdminSettings): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!s.youtubeClientId || !s.youtubeClientSecret || !s.youtubeRefreshToken) return { ok: false, error: "YouTube is not connected." };
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: s.youtubeClientId,
      client_secret: s.youtubeClientSecret,
      refresh_token: s.youtubeRefreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!tokenRes.ok) return { ok: false, error: "YouTube sign-in failed. Reconnect YouTube." };
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return { ok: false, error: "YouTube returned no access token. Reconnect YouTube." };

  const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${encodeURIComponent(remoteId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.ok || res.status === 404) return { ok: true }; // 404: already gone
  if (res.status === 403) return { ok: false, error: "YouTube did not allow deleting. Reconnect YouTube (it asks for one new permission) and try again." };
  return { ok: false, error: `YouTube delete failed (${res.status}): ${await errorText(res)}` };
}

/* -------------------------------- Instagram -------------------------------- */

/** Instagram allows Reels of 3 seconds to 15 minutes. */
const IG_MIN_S = 3;
const IG_MAX_S = 15 * 60;

async function instagramStatus(creationId: string, token: string): Promise<{ status_code?: string; status?: string } | null> {
  try {
    const r = await fetch(`${GRAPH}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(token)}`);
    if (r.ok) return (await r.json()) as { status_code?: string; status?: string };
    console.error("[admin] instagram status check refused", r.status);
  } catch (e) {
    console.error("[admin] instagram status poll failed", e);
  }
  return null;
}

/** Null when the video is ready to publish, otherwise what went wrong. Meta advises waiting no longer than 5 minutes. */
async function waitForInstagram(creationId: string, token: string, maxMs: number): Promise<string | null> {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    await sleep(15_000);
    const s = await instagramStatus(creationId, token);
    if (s?.status_code === "FINISHED") return null;
    if (s?.status_code === "ERROR" || s?.status_code === "EXPIRED") return `Instagram could not process the video (${cut(s.status || s.status_code, 200)}).`;
  }
  return `Instagram was still processing the video after ${Math.round(maxMs / 60_000)} minutes.`;
}

export async function postToInstagram(video: VideoDoc, s: AdminSettings): Promise<PostOutcome> {
  const id = s.instagramUserId?.trim();
  const token = s.instagramToken?.trim();
  if (!id || !token) return { ok: false, notConnected: true };
  if (!/^\d+$/.test(id)) return { ok: false, error: "Instagram account ID must be numbers only." };
  if (video.duration && (video.duration < IG_MIN_S || video.duration > IG_MAX_S)) {
    return { ok: false, error: "Instagram only takes videos between 3 seconds and 15 minutes long." };
  }
  const notReady = await prepareSocialVideo(video.publicId!);
  if (notReady) return { ok: false, error: notReady };

  const params = new URLSearchParams({
    media_type: "REELS",
    video_url: socialVideoUrl(video.publicId!),
    caption: captionFor(video, s, 2200),
    share_to_feed: "true",
    access_token: token,
  });
  // Instagram wants a JPEG and crops it to 9:16 from the middle.
  if (video.customThumbnail) params.set("cover_url", youtubeThumbnailUrl(video.customThumbnail));

  const create = await fetch(`${GRAPH}/${id}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  if (!create.ok) return { ok: false, error: await graphError("Instagram", create) };
  const { id: creationId } = (await create.json()) as { id?: string };
  if (!creationId) return { ok: false, error: "Instagram returned no upload id." };

  // Publishing before Instagram finishes processing fails with "Media ID is not available".
  const problem = await waitForInstagram(creationId, token, 270_000);
  if (problem) return { ok: false, error: `${problem} Nothing was posted; try again.` };

  let mediaId: string | undefined;
  let publishError = "";
  try {
    const pub = await fetch(`${GRAPH}/${id}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ creation_id: creationId, access_token: token }),
    });
    if (pub.ok) mediaId = ((await pub.json()) as { id?: string }).id;
    else publishError = await graphError("Instagram", pub);
  } catch (e) {
    console.error("[admin] instagram publish call failed", e);
    publishError = "The connection to Instagram broke while publishing. Look at the Instagram profile before trying again.";
  }
  // The post may have gone out although the answer was an error or got lost: never report that as failed, a retry would post it twice.
  if (publishError && (await instagramStatus(creationId, token))?.status_code !== "PUBLISHED") return { ok: false, error: publishError };

  let url: string | undefined;
  if (mediaId) {
    const link = await fetch(`${GRAPH}/${mediaId}?fields=permalink&access_token=${encodeURIComponent(token)}`).catch((e) => {
      console.error("[admin] instagram permalink lookup failed", e);
      return null;
    });
    if (link?.ok) url = ((await link.json()) as { permalink?: string }).permalink;
  }
  return { ok: true, remoteId: mediaId, url };
}

/* -------------------------------- Facebook -------------------------------- */

/** The thumbnail chosen at upload, as a JPEG. Null when there is none or it cannot be read: the post still goes out. */
async function thumbnailFile(video: VideoDoc): Promise<Blob | null> {
  if (!video.customThumbnail) return null;
  try {
    const img = await fetch(youtubeThumbnailUrl(video.customThumbnail));
    if (img.ok) return await img.blob();
    console.error("[admin] thumbnail download failed", img.status);
  } catch (error) {
    console.error("[admin] thumbnail download failed", error);
  }
  return null;
}

interface FacebookVideo {
  permalink_url?: string;
  status?: { video_status?: string; processing_phase?: { error?: { message?: string }; errors?: { message?: string }[] } };
}

/** Facebook answers before it has processed the file, so look for up to a minute whether it really worked. */
async function followFacebookVideo(videoId: string, token: string): Promise<{ error?: string; url?: string }> {
  let url: string | undefined;
  for (let i = 0; i < 4; i++) {
    await sleep(15_000);
    try {
      const r = await fetch(`${GRAPH}/${videoId}?fields=status,permalink_url&access_token=${encodeURIComponent(token)}`);
      if (!r.ok) {
        console.error("[admin] facebook status check refused", r.status);
        continue;
      }
      const v = (await r.json()) as FacebookVideo;
      if (v.permalink_url) url = new URL(v.permalink_url, "https://www.facebook.com").toString();
      const state = v.status?.video_status;
      if (state === "ready") return { url };
      if (state === "error" || state === "upload_failed" || state === "expired") {
        const phase = v.status?.processing_phase;
        const why = phase?.error?.message ?? phase?.errors?.[0]?.message;
        return { error: `Facebook could not process the video${why ? ` (${cut(why, 200)})` : ""}.` };
      }
    } catch (e) {
      console.error("[admin] facebook status poll failed", e);
    }
  }
  return { url }; // still processing: Facebook finishes on its own
}

export async function postToFacebook(video: VideoDoc, s: AdminSettings): Promise<PostOutcome> {
  const pageId = s.facebookPageId?.trim();
  const token = s.facebookPageToken?.trim();
  if (!pageId || !token) return { ok: false, notConnected: true };
  if (!/^\d+$/.test(pageId)) return { ok: false, error: "Facebook Page ID must be numbers only." };
  const notReady = await prepareSocialVideo(video.publicId!);
  if (notReady) return { ok: false, error: notReady };

  const form = new FormData();
  form.set("file_url", socialVideoUrl(video.publicId!));
  form.set("title", cut(video.title || "", 250));
  form.set("description", captionFor(video, s, 5000));
  form.set("access_token", token);
  // Facebook takes the thumbnail only as a file, not as an address.
  const thumbnail = await thumbnailFile(video);
  if (thumbnail) form.set("thumb", thumbnail, "thumbnail.jpg");

  const res = await fetch(`${GRAPH.replace("//graph.", "//graph-video.")}/${pageId}/videos`, { method: "POST", body: form });
  if (!res.ok) return { ok: false, error: await graphError("Facebook", res) };
  const videoId = ((await res.json()) as { id?: string }).id;
  if (!videoId) return { ok: false, error: "Facebook accepted the video but returned no video id. Look at the Page before trying again." };
  const { error, url } = await followFacebookVideo(videoId, token);
  if (error) return { ok: false, error };
  return { ok: true, remoteId: videoId, url: url ?? `https://www.facebook.com/${videoId}` };
}

/* ------------------------------- dispatcher ------------------------------- */

export async function postToChannel(channel: Channel, video: VideoDoc, settings: AdminSettings): Promise<PostOutcome> {
  try {
    if (channel === "youtube") return await postToYouTube(video, settings);
    if (channel === "instagram") return await postToInstagram(video, settings);
    return await postToFacebook(video, settings);
  } catch (error) {
    console.error(`[admin] ${channel} post crashed`, error);
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export interface YouTubeStats {
  views: number;
  /** Missing when the channel hides like counts. */
  likes?: number;
}

/** Views and likes for videos we posted, keyed by YouTube video id. Videos removed from YouTube are simply absent. */
export async function youTubeStats(ids: string[], s: AdminSettings): Promise<{ ok: true; stats: Record<string, YouTubeStats> } | { ok: false; error: string }> {
  if (!s.youtubeClientId || !s.youtubeClientSecret || !s.youtubeRefreshToken) return { ok: false, error: "YouTube is not connected." };
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: s.youtubeClientId,
      client_secret: s.youtubeClientSecret,
      refresh_token: s.youtubeRefreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!tokenRes.ok) return { ok: false, error: "YouTube sign-in failed. Reconnect YouTube." };
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return { ok: false, error: "YouTube returned no access token. Reconnect YouTube." };

  const stats: Record<string, YouTubeStats> = {};
  // The API takes at most 50 ids per request.
  for (let i = 0; i < ids.length; i += 50) {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ids.slice(i, i + 50).map(encodeURIComponent).join(",")}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ok: false, error: `YouTube did not return the numbers (${res.status}).` };
    const data = (await res.json()) as { items?: { id: string; statistics?: { viewCount?: string; likeCount?: string } }[] };
    for (const item of data.items ?? []) {
      const likes = item.statistics?.likeCount;
      stats[item.id] = { views: Number(item.statistics?.viewCount ?? 0), likes: likes === undefined ? undefined : Number(likes) };
    }
  }
  return { ok: true, stats };
}
