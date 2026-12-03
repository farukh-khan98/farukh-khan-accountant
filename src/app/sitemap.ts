import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/** One entry per public page. Add new pages (services, blog posts) here as they are built. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.8 },
  ];
}
