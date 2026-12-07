import type { MetadataRoute } from "next";
import { defaultTools } from "@/data/tools";
import { absoluteUrl } from "@/lib/seo";
import { getPosts } from "@/sanity/lib/fetch";

/** One entry per public page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: absoluteUrl(`/insights/${p.slug}`),
    lastModified: p.publishedAt,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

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
    ...toolEntries,
    ...postEntries,
  ];
}
