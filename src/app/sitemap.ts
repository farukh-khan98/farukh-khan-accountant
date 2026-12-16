import type { MetadataRoute } from "next";
import { defaultTools } from "@/data/tools";
import { absoluteUrl } from "@/lib/seo";
import { getPosts, getServicePages } from "@/sanity/lib/fetch";

/** One entry per public page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  const servicePages = await getServicePages();
  // Pages are rebuilt on every deploy, so the build date is the honest "last updated" for the fixed pages.
  const lastModified = new Date();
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
      lastModified,
      changeFrequency: "monthly",
      priority: 0.85,
    }));

  const serviceEntries: MetadataRoute.Sitemap = servicePages.map((s) => ({ url: absoluteUrl(`/services/${s.slug}`), lastModified, changeFrequency: "monthly", priority: 0.85 }));

  return [
    { url: absoluteUrl("/"), lastModified, changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/about"), lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/services"), lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/contact"), lastModified, changeFrequency: "yearly", priority: 0.7 },
    { url: absoluteUrl("/insights"), lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/tools"), lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/privacy-policy"), lastModified, changeFrequency: "yearly", priority: 0.3 },
    ...serviceEntries,
    ...toolEntries,
    ...postEntries,
  ];
}
