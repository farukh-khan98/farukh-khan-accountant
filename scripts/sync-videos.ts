/**
 * Adds new YouTube uploads to Sanity so they show on /videos, then tells the site to refresh.
 *  - Reads the channel's free RSS feed (15 newest public videos). If the feed is down and YOUTUBE_API_KEY is set, it uses the Data API.
 *  - Creates a `video` document with the id `video-<youtubeId>` only when it does not exist yet: running it twice never makes duplicates,
 *    and anything edited by hand in Sanity is never overwritten.
 *  - New videos get level "basic" and topics guessed from the title; fix them in Sanity (or set a series) if needed.
 *  - Calls POST /api/revalidate when something was added.
 *
 *   npm run sync:videos            (add --dry to only print what would be added)
 *
 * .env.local: NEXT_PUBLIC_SANITY_PROJECT_ID, SANITY_API_WRITE_TOKEN, YOUTUBE_CHANNEL_ID, and for the refresh call
 * NEXT_PUBLIC_SITE_URL + REVALIDATE_SECRET. Optional: YOUTUBE_API_KEY (fallback only).
 */
import { createClient } from "@sanity/client";
import { clip, inferTopics, parseApiItems, parseFeed, slugify, type FeedVideo } from "../src/lib/youtubeFeed.ts";

const dry = process.argv.includes("--dry");
const env = process.env;
const projectId = env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const token = env.SANITY_API_WRITE_TOKEN;
const channelId = env.YOUTUBE_CHANNEL_ID?.trim();
if (!projectId || !token || !channelId || !/^UC[A-Za-z0-9_-]{22}$/.test(channelId)) {
  console.error("Set NEXT_PUBLIC_SANITY_PROJECT_ID, SANITY_API_WRITE_TOKEN and YOUTUBE_CHANNEL_ID (starts with UC, 24 characters) in .env.local");
  process.exit(1);
}

const client = createClient({ projectId, dataset: env.NEXT_PUBLIC_SANITY_DATASET ?? "production", apiVersion: "2025-01-01", token, useCdn: false });

async function get(url: string, tries = 3): Promise<Response> {
  let last = "";
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (res.ok) return res;
      last = `HTTP ${res.status}`;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    if (i < tries) await new Promise((r) => setTimeout(r, 2000 * i));
  }
  throw new Error(`${last} (${new URL(url).pathname})`);
}

async function loadVideos(): Promise<FeedVideo[]> {
  try {
    const res = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
    return parseFeed(await res.text());
  } catch (error) {
    console.warn(`RSS feed unavailable: ${error instanceof Error ? error.message : error}`);
    const key = env.YOUTUBE_API_KEY?.trim();
    if (!key) throw new Error("The feed is down and YOUTUBE_API_KEY is not set, so there is nothing to read. Try again in a few minutes.", { cause: error });
    console.warn("Using the YouTube Data API instead.");
    const uploads = `UU${channelId!.slice(2)}`;
    const res = await get(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${uploads}&key=${encodeURIComponent(key)}`);
    return parseApiItems(await res.json());
  }
}

const videos = await loadVideos();
console.log(`Found ${videos.length} video(s) on the channel.`);

const existing = new Set<string>(await client.fetch(`*[_type == "video"].youtubeId`));
const slugsTaken = new Set<string>(await client.fetch(`*[_type == "video"].slug.current`));
let added = 0;

for (const v of videos.reverse()) {
  if (existing.has(v.youtubeId)) continue;
  let slug = slugify(v.title) || `video-${v.youtubeId.toLowerCase()}`;
  if (slugsTaken.has(slug)) slug = `${slug}-${v.youtubeId.slice(0, 5).toLowerCase()}`;
  slugsTaken.add(slug);

  const doc = {
    _id: `video-${v.youtubeId}`,
    _type: "video",
    youtubeId: v.youtubeId,
    format: v.format,
    title: clip(v.title, 120),
    slug: { _type: "slug", current: slug },
    description: clip(v.description || v.title, 500),
    publishedAt: v.publishedAt ? new Date(v.publishedAt).toISOString() : new Date().toISOString(),
    level: "basic",
    topics: inferTopics(`${v.title} ${v.description}`),
    featured: false,
  };
  console.log(`${dry ? "[dry] would add" : "adding"} ${doc.format}: ${doc.title}  (/videos/${slug}, topics: ${doc.topics.join(", ") || "none"})`);
  if (!dry) await client.createIfNotExists(doc);
  added += 1;
}
console.log(added ? `${dry ? "Would add" : "Added"} ${added} new video(s).` : "No new videos.");

const site = env.NEXT_PUBLIC_SITE_URL?.trim();
const secret = env.REVALIDATE_SECRET?.trim();
if (added && !dry) {
  if (!site || !secret) {
    console.warn("NEXT_PUBLIC_SITE_URL or REVALIDATE_SECRET is not set: the site was not told to refresh.");
  } else {
    const res = await fetch(new URL("/api/revalidate", site), { method: "POST", headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(20_000) });
    console.log(res.ok ? "Site refresh requested ✓" : `Site refresh failed: HTTP ${res.status}`);
    if (!res.ok) process.exitCode = 1;
  }
}
