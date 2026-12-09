import { describe, expect, it } from "vitest";
import type { VideoSummary } from "@/types/videos";
import { embedUrl, filterVideos, onlyShorts, onlyVideos, formatDuration, inSeriesOrder, isoDuration, isYoutubeId, relatedVideos, thumbnailUrl, topicsOf } from "./videos";

const v = (slug: string, extra: Partial<VideoSummary> = {}): VideoSummary => ({
  youtubeId: "dQw4w9WgXcQ",
  title: slug,
  slug,
  description: "",
  publishedAt: "2026-12-01T00:00:00Z",
  format: "video",
  level: "basic",
  topics: [],
  featured: false,
  ...extra,
});

describe("youtube helpers", () => {
  it("accepts only real 11-character ids", () => {
    expect(isYoutubeId("dQw4w9WgXcQ")).toBe(true);
    expect(isYoutubeId("short")).toBe(false);
    expect(isYoutubeId("dQw4w9WgXc/")).toBe(false);
    expect(isYoutubeId('"><script>1')).toBe(false);
    expect(isYoutubeId(undefined)).toBe(false);
  });
  it("builds the privacy-friendly embed and the thumbnail", () => {
    expect(embedUrl("dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(thumbnailUrl("dQw4w9WgXcQ")).toBe("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
  });
});

describe("durations", () => {
  it("formats for people", () => {
    expect(formatDuration(45)).toBe("45 sec");
    expect(formatDuration(60)).toBe("1 min");
    expect(formatDuration(125)).toBe("2 min 5 s");
    expect(formatDuration(undefined)).toBe("");
  });
  it("formats for Google (ISO 8601)", () => {
    expect(isoDuration(60)).toBe("PT1M");
    expect(isoDuration(65)).toBe("PT1M5S");
    expect(isoDuration(45)).toBe("PT45S");
    expect(isoDuration(3725)).toBe("PT1H2M5S");
    expect(isoDuration(0)).toBeUndefined();
  });
});

describe("browsing", () => {
  const list = [v("a", { topics: ["GST"], level: "basic" }), v("b", { topics: ["Tally", "GST"], level: "advanced" }), v("c", { topics: ["TDS"], level: "basic" })];
  it("filters by topic and level together", () => {
    expect(filterVideos(list, null, null)).toHaveLength(3);
    expect(filterVideos(list, "GST", null).map((x) => x.slug)).toEqual(["a", "b"]);
    expect(filterVideos(list, "GST", "advanced").map((x) => x.slug)).toEqual(["b"]);
    expect(filterVideos(list, "Income Tax", null)).toEqual([]);
  });
  it("lists topics in the menu order, unknown ones last", () => {
    expect(topicsOf([v("x", { topics: ["Zebra", "TDS"] }), v("y", { topics: ["Tally", "GST"] })])).toEqual(["Tally", "GST", "TDS", "Zebra"]);
  });
  it("puts series episodes in watching order", () => {
    const eps = [v("e3", { episode: 3 }), v("e1", { episode: 1 }), v("x", { publishedAt: "2026-01-01T00:00:00Z" })];
    expect(inSeriesOrder(eps).map((x) => x.slug)).toEqual(["e1", "e3", "x"]);
  });
  it("picks related videos: same series, then same topic, then newest, never itself", () => {
    const cur = v("cur", { series: { title: "S", slug: "s" }, topics: ["GST"] });
    const all = [cur, v("n1"), v("t1", { topics: ["GST"] }), v("s1", { series: { title: "S", slug: "s" } }), v("n2")];
    expect(relatedVideos(cur, all, 3).map((x) => x.slug)).toEqual(["s1", "t1", "n1"]);
    expect(relatedVideos(cur, [cur], 3)).toEqual([]);
  });
  it("splits Shorts from ordinary videos", () => {
    const all = [v("a"), v("b", { format: "short" }), v("c")];
    expect(onlyShorts(all).map((x) => x.slug)).toEqual(["b"]);
    expect(onlyVideos(all).map((x) => x.slug)).toEqual(["a", "c"]);
  });
});
