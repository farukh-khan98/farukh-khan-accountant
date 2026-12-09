import type { MetadataRoute } from "next";
import { defaultTools } from "@/data/tools";
import { absoluteUrl } from "@/lib/seo";
import { getPosts, getVideoSeries, getVideos } from "@/sanity/lib/fetch";

/** One entry per public page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, videos, series] = await Promise.all([getPosts(), getVideos(), getVideoSeries()]);
  const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: absoluteUrl(`/insights/${p.slug}`),
    lastModified: p.publishedAt,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const videoEntries: MetadataRoute.Sitemap = videos.map((v) => ({
    url: absoluteUrl(`/videos/${v.slug}`),
    lastModified: v.publishedAt,
    changeFrequency: "monthly",
    priority: 0.6,
  }));
  const seriesEntries: MetadataRoute.Sitemap = series
    .filter((s) => s.count > 0)
    .map((s) => ({ url: absoluteUrl(`/videos/series/${s.slug}`), changeFrequency: "weekly", priority: 0.6 }));

  const toolEntries: MetadataRoute.Sitemap = defaultTools
    .filter((t) => t.status !== "hidden")
    .map((t) => ({
      url: absoluteUrl(`/tools/${t.slug}`),
      changeFrequency: "monthly",
      priority: 0.85,
    }));

  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/expertise"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.7 },
    { url: absoluteUrl("/insights"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/tools"), changeFrequency: "weekly", priority: 0.9 },
    // the Videos page is listed once there is a video to show
    ...(videos.length ? [{ url: absoluteUrl("/videos"), changeFrequency: "daily" as const, priority: 0.7 }] : []),
    ...(videos.some((v) => v.format === "short") ? [{ url: absoluteUrl("/videos/shorts"), changeFrequency: "daily" as const, priority: 0.5 }] : []),
    ...toolEntries,
    ...postEntries,
    ...seriesEntries,
    ...videoEntries,
  ];
}
