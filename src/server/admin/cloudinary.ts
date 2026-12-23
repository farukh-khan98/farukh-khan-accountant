/** Cloudinary: signed browser uploads (no file ever passes through the Worker), delivery URLs, delete. */

export const UPLOAD_FOLDER = "farukh-khan/admin-videos";

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function cloudName(): string {
  return process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
}

async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sign(params: Record<string, string | number>, secret: string): Promise<string> {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return sha1Hex(base + secret);
}

/** Parameters the browser needs to upload one video straight to Cloudinary. */
export async function createUploadSignature() {
  const c = config();
  if (!c) throw new Error("Cloudinary is not configured (CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET).");
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sign({ folder: UPLOAD_FOLDER, timestamp }, c.apiSecret);
  return { cloudName: c.cloudName, apiKey: c.apiKey, timestamp, folder: UPLOAD_FOLDER, signature };
}

/** Only accept video URLs that really are in our Cloudinary account and folder. */
export function isOurVideo(publicId: string, url: string): boolean {
  const name = cloudName();
  if (!name) return false;
  return (
    publicId.startsWith(`${UPLOAD_FOLDER}/`) &&
    /^[\w\-/]+$/.test(publicId) &&
    url.startsWith(`https://res.cloudinary.com/${name}/video/upload/`) &&
    url.includes(publicId)
  );
}

/** Same video as an H.264 + AAC MP4, at most 1920 pixels on either side: what Instagram and Facebook accept. */
export function socialVideoUrl(publicId: string): string {
  return `https://res.cloudinary.com/${cloudName()}/video/upload/w_1920,h_1920,c_limit/f_mp4,vc_h264,ac_aac/${publicId}.mp4`;
}

/** Meta takes files up to 300 MB on Instagram. */
const MAX_SOCIAL_BYTES = 300 * 1024 * 1024;

/**
 * Cloudinary makes the MP4 on the first request, and answers 423 while a long one is still being made. Ask for it
 * before giving Meta the address, so Meta never gets an error page. Null when ready, otherwise what went wrong.
 */
export async function prepareSocialVideo(publicId: string): Promise<string | null> {
  const url = socialVideoUrl(publicId);
  for (let i = 0; i < 12; i++) {
    if (i) await new Promise((r) => setTimeout(r, 10_000));
    const res = await fetch(url, { method: "HEAD" });
    if (res.ok) {
      return Number(res.headers.get("content-length") ?? 0) > MAX_SOCIAL_BYTES ? "The video is over 300 MB, too big for Instagram and Facebook." : null;
    }
    if (res.status !== 423) {
      return `The video could not be prepared for posting (${res.status}${res.headers.get("x-cld-error") ? `: ${res.headers.get("x-cld-error")!.slice(0, 160)}` : ""}).`;
    }
  }
  return "The video is still being prepared. Nothing was posted; try again in a few minutes.";
}

export function thumbnailUrl(publicId: string): string {
  return `https://res.cloudinary.com/${cloudName()}/video/upload/so_1,w_480,c_limit,f_jpg,q_auto/${publicId}.jpg`;
}

/** Only accept thumbnail images that really are in our Cloudinary account and folder. */
export function isOurImage(url: string): boolean {
  const name = cloudName();
  return Boolean(name) && url.startsWith(`https://res.cloudinary.com/${name}/image/upload/`) && url.includes(`/${UPLOAD_FOLDER}/`) && /^[\w\-./:]+$/.test(url);
}

/** A custom thumbnail as a JPEG up to 1280px wide, safely under YouTube's 2 MB limit. */
export function youtubeThumbnailUrl(url: string): string {
  return url.replace("/image/upload/", "/image/upload/w_1280,c_limit,f_jpg,q_auto/");
}

export async function destroyVideo(publicId: string): Promise<void> {
  const c = config();
  if (!c) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp, invalidate: "true" };
  const signature = await sign(params, c.apiSecret);
  const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: c.apiKey, signature });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloudName}/video/destroy`, { method: "POST", body });
  if (!res.ok) console.error("[admin] Cloudinary delete failed", res.status, (await res.text()).slice(0, 200));
}
