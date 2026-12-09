import type { VideoLevel, VideoSummary } from "@/types/videos";

/** A YouTube video ID is always 11 letters, digits, "-" or "_". Anything else is never put in a URL. */
export const isYoutubeId = (id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);

/** Privacy-friendly player address (no tracking cookies until the visitor plays). */
export const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** 16:9 picture YouTube makes for every upload (hqdefault has black bars, which the 16:9 frame crops). */
export const thumbnailUrl = (id: string, size: "mq" | "hq" = "hq") => `https://i.ytimg.com/vi/${id}/${size}default.jpg`;

export const LEVELS: Array<{ value: VideoLevel; label: string }> = [
  { value: "basic", label: "Basic" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];
export const levelLabel = (level: string) => LEVELS.find((l) => l.value === level)?.label ?? "Basic";

/** The topics Farukh covers, in menu order. Topics typed into Sanity that are not listed here still show up after these. */
export const TOPIC_ORDER = ["Tally", "GST", "TDS", "Income Tax", "Accounting"];

/** Topics present in `videos`, listed ones first. */
export function topicsOf(videos: Array<Pick<VideoSummary, "topics">>): string[] {
  const seen = new Set<string>();
  videos.forEach((v) => v.topics.forEach((t) => seen.add(t)));
  const rank = (t: string) => (TOPIC_ORDER.includes(t) ? TOPIC_ORDER.indexOf(t) : TOPIC_ORDER.length);
  return [...seen].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Videos matching the chosen topic and level (null = any), keeping their order. */
export function filterVideos(videos: VideoSummary[], topic: string | null, level: VideoLevel | null): VideoSummary[] {
  return videos.filter((v) => (!topic || v.topics.includes(topic)) && (!level || v.level === level));
}

/** "1 min", "2 min 5 s". Empty when the length is unknown. */
export function formatDuration(seconds?: number): string {
  if (!seconds || seconds < 1) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (m === 0) return `${s} sec`;
  return s ? `${m} min ${s} s` : `${m} min`;
}

/** ISO 8601 duration for VideoObject ("PT1M5S"), or undefined when unknown. */
export function isoDuration(seconds?: number): string | undefined {
  if (!seconds || seconds < 1) return undefined;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

/**
 * Up to `limit` videos to show under a video: the rest of its series first, then the same topics, then the newest.
 * `all` is newest first.
 */
export function relatedVideos(current: Pick<VideoSummary, "slug" | "series" | "topics">, all: VideoSummary[], limit = 3): VideoSummary[] {
  const others = all.filter((v) => v.slug !== current.slug);
  const sameSeries = current.series ? others.filter((v) => v.series?.slug === current.series?.slug) : [];
  const sameTopic = others.filter((v) => v.topics.some((t) => current.topics.includes(t)));
  const out: VideoSummary[] = [];
  for (const v of [...sameSeries, ...sameTopic, ...others]) if (!out.includes(v)) out.push(v);
  return out.slice(0, limit);
}

/** YouTube Shorts only (vertical). */
export const onlyShorts = (videos: VideoSummary[]) => videos.filter((v) => v.format === "short");

/** Ordinary (wide) videos only. */
export const onlyVideos = (videos: VideoSummary[]) => videos.filter((v) => v.format !== "short");

/** Episodes in watching order: by episode number, then oldest first. */
export const inSeriesOrder = (videos: VideoSummary[]) =>
  [...videos].sort((a, b) => (a.episode ?? Infinity) - (b.episode ?? Infinity) || a.publishedAt.localeCompare(b.publishedAt));
