/** Reading a channel's new uploads: from the free YouTube RSS feed, or from the YouTube Data API. No imports, so the sync script can run it directly. */

export type VideoFormat = "video" | "short";

export interface FeedVideo {
  youtubeId: string;
  /** "short" for YouTube Shorts (vertical, up to 3 minutes), otherwise "video" */
  format: VideoFormat;
  title: string;
  description: string;
  /** ISO date */
  publishedAt: string;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
/** A Short is linked as youtube.com/shorts/<id> in the feed; creators also tag them #shorts. */
const isShort = (link: string, text: string) => /youtube\.com\/shorts\//i.test(link) || /#shorts?\b/i.test(text);

const tag = (xml: string, name: string) => decode(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]?.trim() ?? "");

/** Entries of `https://www.youtube.com/feeds/videos.xml?channel_id=...` (the 15 newest public videos). */
export function parseFeed(xml: string): FeedVideo[] {
  const out: FeedVideo[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const entry = m[1];
    const youtubeId = tag(entry, "yt:videoId");
    if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) continue;
    const title = tag(entry, "title");
    const description = tag(entry, "media:description");
    const link = entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/)?.[1] ?? entry.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? "";
    out.push({ youtubeId, format: isShort(link, `${title} ${description}`) ? "short" : "video", title, description, publishedAt: tag(entry, "published") });
  }
  return out;
}

/** Items of the Data API `playlistItems` answer for the channel's uploads playlist. */
export function parseApiItems(json: unknown): FeedVideo[] {
  const items = (json as { items?: Array<{ snippet?: { resourceId?: { videoId?: string }; title?: string; description?: string; publishedAt?: string } }> })?.items ?? [];
  const out: FeedVideo[] = [];
  for (const it of items) {
    const s = it.snippet;
    const youtubeId = s?.resourceId?.videoId ?? "";
    if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeId) || !s?.title || s.title === "Private video" || s.title === "Deleted video") continue;
    // the Data API does not say which uploads are Shorts, so only the #shorts tag can tell
    out.push({ youtubeId, format: isShort("", `${s.title} ${s.description ?? ""}`) ? "short" : "video", title: s.title, description: s.description ?? "", publishedAt: s.publishedAt ?? "" });
  }
  return out;
}

/** Topics found in a title and description, in the Studio's list. */
export function inferTopics(text: string): string[] {
  const t = text.toLowerCase();
  const rules: Array<[string, RegExp]> = [
    ["Tally", /\btally/],
    ["GST", /\bgst|gstr|\bitc\b|e-?invoice|e-?way/],
    ["TDS", /\btds\b|\btcs\b/],
    ["Income Tax", /income tax|\bitr\b|income-tax/],
    ["Accounting", /accounting|ledger|voucher|bookkeeping|debit|credit|balance sheet/],
  ];
  return rules.filter(([, re]) => re.test(t)).map(([name]) => name);
}

/** ASCII web address from a title ("" when the title has no Latin letters, e.g. Hindi in Devanagari). */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

/** Cut text to `max` characters on a word edge, adding "…" when shortened. */
export function clip(s: string, max: number): string {
  const text = s.replace(/\s+\n/g, "\n").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
