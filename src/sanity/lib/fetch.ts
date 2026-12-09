import { aboutData } from "@/data/about";
import { contactData } from "@/data/contact";
import { expertiseData } from "@/data/expertise";
import { homeData } from "@/data/home";
import { defaultPosts, insightsData } from "@/data/insights";
import { videosData, type VideosPageData } from "@/data/videos";
import {
  defaultComplianceDates,
  defaultTaxConfig,
  defaultTools,
  defaultToolsHub,
  getToolBySlug,
} from "@/data/tools";
import type { AboutPageData } from "@/types/about";
import type { ContactPageData } from "@/types/contact";
import type { ExpertisePageData } from "@/types/expertise";
import type { HomePageData, SiteSettings } from "@/types/home";
import type { InsightsPageData, PostDetail, PostSummary } from "@/types/insights";
import type { VideoDetail, VideoSeries, VideoSummary } from "@/types/videos";
import type { ComplianceDateEntry, TaxConfig, ToolDoc, ToolsHubData } from "@/types/tools";
import { cacheTag } from "next/cache";
import { isSanityConfigured } from "../env";
import { sanityFetch } from "./live";
import { mergeDefaults } from "./merge";
import {
  ABOUT_QUERY,
  CONTACT_QUERY,
  COMPLIANCE_DATES_QUERY,
  HOME_QUERY,
  INSIGHTS_PAGE_QUERY,
  VIDEOS_PAGE_QUERY,
  POSTS_QUERY,
  POST_BY_SLUG_QUERY,
  SITE_QUERY,
  TAX_CONFIG_QUERY,
  TOOLS_HUB_QUERY,
  TOOLS_LIST_QUERY,
  TOOL_BY_SLUG_QUERY,
  VIDEOS_QUERY,
  VIDEO_BY_SLUG_QUERY,
  VIDEO_SERIES_QUERY,
  EXPERTISE_QUERY } from "./queries";

/** Homepage content: Sanity first, falling back field-by-field to `src/data/home.ts`. */
export async function getHomePage(): Promise<HomePageData> {
  "use cache";

  if (!isSanityConfigured) return homeData;
  try {
    const [{ data: doc }, posts] = await Promise.all([sanityFetch({ query: HOME_QUERY }), getPosts()]);
    const merged = mergeDefaults(homeData, doc);
    // The "Notes from the ledger" slider always shows the newest articles: three at a time, the rest behind the arrows.
    if (posts.length) {
      merged.blog = {
        ...merged.blog,
        posts: posts.slice(0, 9).map((p) => ({ tag: p.category, title: p.title, href: `/insights/${p.slug}`, image: p.image })),
      };
    }
    return merged;
  } catch (error) {
    console.error("[sanity] homePage fetch failed, using defaults", error);
    return homeData;
  }
}

/** About-page content: Sanity first, falling back field-by-field to `src/data/about.ts`. */
export async function getAboutPage(): Promise<AboutPageData> {
  "use cache";

  if (!isSanityConfigured) return aboutData;
  try {
    const { data: doc } = await sanityFetch({ query: ABOUT_QUERY });
    return mergeDefaults(aboutData, doc);
  } catch (error) {
    console.error("[sanity] aboutPage fetch failed, using defaults", error);
    return aboutData;
  }
}

/** Expertise-page content: Sanity first, falling back field-by-field to `src/data/expertise.ts`. */
export async function getExpertisePage(): Promise<ExpertisePageData> {
  "use cache";

  if (!isSanityConfigured) return expertiseData;
  try {
    const { data: doc } = await sanityFetch({ query: EXPERTISE_QUERY });
    return mergeDefaults(expertiseData, doc);
  } catch (error) {
    console.error("[sanity] expertisePage fetch failed, using defaults", error);
    return expertiseData;
  }
}

/** Contact-page content: Sanity first, falling back field-by-field to `src/data/contact.ts`. */
export async function getContactPage(): Promise<ContactPageData> {
  "use cache";

  if (!isSanityConfigured) return contactData;
  try {
    const { data: doc } = await sanityFetch({ query: CONTACT_QUERY });
    return mergeDefaults(contactData, doc);
  } catch (error) {
    console.error("[sanity] contactPage fetch failed, using defaults", error);
    return contactData;
  }
}

/** Site-wide settings (header CV link, CTA band, footer). */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";

  if (!isSanityConfigured) return homeData.site;
  try {
    const { data: doc } = await sanityFetch({ query: SITE_QUERY });
    return mergeDefaults(homeData.site, doc);
  } catch (error) {
    console.error("[sanity] siteSettings fetch failed, using defaults", error);
    return homeData.site;
  }
}

/** Tools hub (/tools): Sanity first, falling back to `defaultToolsHub`. */
export async function getToolsHub(): Promise<ToolsHubData> {
  "use cache";

  if (!isSanityConfigured) return defaultToolsHub;
  try {
    const { data: doc } = await sanityFetch({ query: TOOLS_HUB_QUERY });
    return mergeDefaults(defaultToolsHub, doc);
  } catch (error) {
    console.error("[sanity] toolsHub fetch failed, using defaults", error);
    return defaultToolsHub;
  }
}

/** All live tools: merges Sanity tool docs onto defaults by slug. */
export async function getToolsList(): Promise<ToolDoc[]> {
  "use cache";

  if (!isSanityConfigured) return defaultTools;
  try {
    const { data: docs } = await sanityFetch({ query: TOOLS_LIST_QUERY });
    if (!Array.isArray(docs) || docs.length === 0) return defaultTools;
    const bySlug = new Map<string, Partial<ToolDoc>>();
    for (const d of docs) {
      if (d && typeof d.slug === "string") bySlug.set(d.slug, d as Partial<ToolDoc>);
    }
    return defaultTools.map((def) => mergeDefaults(def, bySlug.get(def.slug)));
  } catch (error) {
    console.error("[sanity] toolsList fetch failed, using defaults", error);
    return defaultTools;
  }
}

/** Single tool page data by slug. */
export async function getTool(slug: string): Promise<ToolDoc> {
  "use cache";

  const fallback = getToolBySlug(slug) ?? defaultTools[0];
  if (!isSanityConfigured) return fallback;
  try {
    const { data: doc } = await sanityFetch({ query: TOOL_BY_SLUG_QUERY, params: { slug } });
    return mergeDefaults(fallback, doc);
  } catch (error) {
    console.error(`[sanity] tool (${slug}) fetch failed, using defaults`, error);
    return fallback;
  }
}

/** Central tax configuration singleton (rates, slabs, thresholds, rules). */
export async function getTaxConfig(): Promise<TaxConfig> {
  "use cache";

  if (!isSanityConfigured) return defaultTaxConfig;
  try {
    const { data: doc } = await sanityFetch({ query: TAX_CONFIG_QUERY });
    return mergeDefaults(defaultTaxConfig, doc);
  } catch (error) {
    console.error("[sanity] taxConfig fetch failed, using defaults", error);
    return defaultTaxConfig;
  }
}

/** Statutory compliance due dates from Sanity, falling back to defaults. */
export async function getComplianceDates(): Promise<ComplianceDateEntry[]> {
  "use cache";

  if (!isSanityConfigured) return defaultComplianceDates;
  try {
    const { data: docs } = await sanityFetch({ query: COMPLIANCE_DATES_QUERY });
    if (!Array.isArray(docs) || docs.length === 0) return defaultComplianceDates;
    return docs.map((d, i) => mergeDefaults(defaultComplianceDates[i] ?? defaultComplianceDates[0], d));
  } catch (error) {
    console.error("[sanity] complianceDates fetch failed, using defaults", error);
    return defaultComplianceDates;
  }
}

const toSummary = (p: PostDetail): PostSummary => ({
  title: p.title,
  slug: p.slug,
  category: p.category,
  excerpt: p.excerpt,
  image: p.image,
  publishedAt: p.publishedAt,
  readTime: p.readTime,
});

/** Videos-page wording (channel header, Shorts, labels): Sanity first, falling back field-by-field to `src/data/videos.ts`. */
export async function getVideosPage(): Promise<VideosPageData> {
  "use cache";

  if (!isSanityConfigured) return videosData;
  try {
    const { data: doc } = await sanityFetch({ query: VIDEOS_PAGE_QUERY });
    return mergeDefaults(videosData, doc);
  } catch (error) {
    console.error("[sanity] videosPage fetch failed, using defaults", error);
    return videosData;
  }
}

/** Insights-page wording: Sanity first, falling back field-by-field to `src/data/insights.ts`. */
export async function getInsightsPage(): Promise<InsightsPageData> {
  "use cache";

  if (!isSanityConfigured) return insightsData;
  try {
    const { data: doc } = await sanityFetch({ query: INSIGHTS_PAGE_QUERY });
    return mergeDefaults(insightsData, doc);
  } catch (error) {
    console.error("[sanity] insightsPage fetch failed, using defaults", error);
    return insightsData;
  }
}

/**
 * All published articles, newest first. Until the first article is published in Sanity the starter articles from
 * `src/data/insights.ts` are shown, so the pages are never empty.
 */
export async function getPosts(): Promise<PostSummary[]> {
  "use cache";

  const fallback = defaultPosts.map(toSummary);
  if (!isSanityConfigured) return fallback;
  try {
    const { data } = await sanityFetch({ query: POSTS_QUERY });
    const posts = (data ?? []) as PostSummary[];
    return posts.length ? posts : fallback;
  } catch (error) {
    console.error("[sanity] posts fetch failed, using defaults", error);
    return fallback;
  }
}

/** One article by its web address, or null. */
export async function getPost(slug: string): Promise<PostDetail | null> {
  "use cache";

  const fallback = defaultPosts.find((p) => p.slug === slug) ?? null;
  if (!isSanityConfigured) return fallback;
  try {
    const { data } = await sanityFetch({ query: POST_BY_SLUG_QUERY, params: { slug } });
    if (data) return data as PostDetail;
    // Not in Sanity: show the starter article only while Sanity has no articles at all (so a deleted article stays gone).
    const { data: all } = await sanityFetch({ query: POSTS_QUERY });
    return ((all ?? []) as unknown[]).length ? null : fallback;
  } catch (error) {
    console.error(`[sanity] post (${slug}) fetch failed, using defaults`, error);
    return fallback;
  }
}

/**
 * Videos, featured first then newest first. There are no starter videos: until the first one is published in Sanity the
 * list is empty and the pages show a friendly "coming soon" message. Tagged "videos" so the secured webhook
 * (`/api/revalidate`) can refresh every Videos page the moment the automation adds an entry.
 */
export async function getVideos(): Promise<VideoSummary[]> {
  "use cache";
  cacheTag("videos");

  if (!isSanityConfigured) return [];
  try {
    const { data } = await sanityFetch({ query: VIDEOS_QUERY });
    return (data ?? []) as VideoSummary[];
  } catch (error) {
    console.error("[sanity] videos fetch failed, showing none", error);
    return [];
  }
}

/** One video by its web address, or null. */
export async function getVideo(slug: string): Promise<VideoDetail | null> {
  "use cache";
  cacheTag("videos");

  if (!isSanityConfigured) return null;
  try {
    const { data } = await sanityFetch({ query: VIDEO_BY_SLUG_QUERY, params: { slug } });
    return (data ?? null) as VideoDetail | null;
  } catch (error) {
    console.error(`[sanity] video (${slug}) fetch failed`, error);
    return null;
  }
}

/** Series that have a web address, in the order set in Sanity. */
export async function getVideoSeries(): Promise<VideoSeries[]> {
  "use cache";
  cacheTag("videos");

  if (!isSanityConfigured) return [];
  try {
    const { data } = await sanityFetch({ query: VIDEO_SERIES_QUERY });
    return (data ?? []) as VideoSeries[];
  } catch (error) {
    console.error("[sanity] videoSeries fetch failed, showing none", error);
    return [];
  }
}
