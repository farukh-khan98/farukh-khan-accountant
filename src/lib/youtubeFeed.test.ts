import { describe, expect, it } from "vitest";
import { clip, inferTopics, parseApiItems, parseFeed, slugify } from "./youtubeFeed";

const FEED = `<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
<title>Accounting With Farukh</title>
<entry><id>yt:video:5y1KHeUsnA8</id><yt:videoId>5y1KHeUsnA8</yt:videoId><title>Tally &amp; GST: ITC &#39;mismatch&#39;</title><link rel="alternate" href="https://www.youtube.com/watch?v=5y1KHeUsnA8"/><published>2026-12-09T10:00:00+00:00</published>
<media:group><media:title>x</media:title><media:description>Line one
Line two &lt;b&gt;</media:description></media:group></entry>
<entry><yt:videoId>3uJ7IxF_Yc0</yt:videoId><title>GST in 60 seconds</title><link rel="alternate" href="https://www.youtube.com/shorts/3uJ7IxF_Yc0"/><published>2026-12-10T10:00:00+00:00</published></entry>
<entry><yt:videoId>bad</yt:videoId><title>broken</title></entry>
</feed>`;

describe("parseFeed", () => {
  it("reads valid entries, decodes text and skips broken ones", () => {
    const v = parseFeed(FEED);
    expect(v).toHaveLength(2);
    expect(v[0]).toEqual({ youtubeId: "5y1KHeUsnA8", format: "video", title: "Tally & GST: ITC 'mismatch'", description: "Line one\nLine two <b>", publishedAt: "2026-12-09T10:00:00+00:00" });
  });
  it("tells Shorts from ordinary videos by their /shorts/ link", () => {
    expect(parseFeed(FEED).map((x) => x.format)).toEqual(["video", "short"]);
  });
  it("returns nothing for an error page", () => {
    expect(parseFeed("<html><title>Error 503</title></html>")).toEqual([]);
  });
});

describe("parseApiItems", () => {
  it("keeps real videos and drops private or deleted ones", () => {
    const items = [
      { snippet: { resourceId: { videoId: "5y1KHeUsnA8" }, title: "A", description: "d", publishedAt: "2026-12-09T00:00:00Z" } },
      { snippet: { resourceId: { videoId: "aaaaaaaaaaa" }, title: "Private video" } },
      { snippet: { resourceId: { videoId: "nope" }, title: "B" } },
    ];
    expect(parseApiItems({ items }).map((x) => x.youtubeId)).toEqual(["5y1KHeUsnA8"]);
    expect(parseApiItems({ items: [{ snippet: { resourceId: { videoId: "5y1KHeUsnA8" }, title: "GST tip #shorts" } }] })[0].format).toBe("short");
    expect(parseApiItems(null)).toEqual([]);
  });
});

describe("helpers", () => {
  it("infers topics", () => {
    expect(inferTopics("Tally Prime: GST voucher entry")).toEqual(["Tally", "GST", "Accounting"]);
    expect(inferTopics("Namaste")).toEqual([]);
  });
  it("makes web addresses", () => {
    expect(slugify("Tally Prime: Sample Video!")).toBe("tally-prime-sample-video");
    expect(slugify("टैली")).toBe("");
  });
  it("clips on a word edge", () => {
    expect(clip("short", 10)).toBe("short");
    expect(clip("one two three four", 12)).toBe("one two…");
  });
});
