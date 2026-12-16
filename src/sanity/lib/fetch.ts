import { aboutData } from "@/data/about";
import { contactData } from "@/data/contact";
import { expertiseData } from "@/data/expertise";
import { homeData } from "@/data/home";
import { defaultPosts, insightsData } from "@/data/insights";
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
import { defaultServiceLabels, servicePages as defaultServicePages } from "@/data/services";
import type { ServicePageData } from "@/types/services";
import type { ComplianceDateEntry, TaxConfig, ToolDoc, ToolsHubData } from "@/types/tools";
import { isSanityConfigured } from "../env";
import { sanityFetch } from "./live";
import { mergeDefaults } from "./merge";
import {
  ABOUT_QUERY,
  CONTACT_QUERY,
  COMPLIANCE_DATES_QUERY,
  HOME_QUERY,
  INSIGHTS_PAGE_QUERY,
  POSTS_QUERY,
  POST_BY_SLUG_QUERY,
  SITE_QUERY,
  TAX_CONFIG_QUERY,
  TOOLS_HUB_QUERY,
  TOOLS_LIST_QUERY,
  TOOL_BY_SLUG_QUERY, EXPERTISE_QUERY, SERVICE_PAGES_QUERY } from "./queries";

/** Homepage content: Sanity first, falling back field-by-field to `src/data/home.ts`. */
export async function getHomePage(): Promise<HomePageData> {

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

/** Insights-page wording: Sanity first, falling back field-by-field to `src/data/insights.ts`. */
export async function getInsightsPage(): Promise<InsightsPageData> {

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
 * All service pages: each Sanity "Service page" document is merged over the built-in page with the same slug
 * (empty fields keep the built-in text). A document with a new slug becomes a new page.
 */
export async function getServicePages(): Promise<ServicePageData[]> {
  if (!isSanityConfigured) return defaultServicePages;
  try {
    const { data: docs } = await sanityFetch({ query: SERVICE_PAGES_QUERY });
    if (!Array.isArray(docs) || docs.length === 0) return defaultServicePages;
    const bySlug = new Map<string, Record<string, unknown>>();
    for (const d of docs) if (d && typeof d.slug === "string") bySlug.set(d.slug, d as Record<string, unknown>);
    const merged = defaultServicePages.map((def) => mergeDefaults(def, bySlug.get(def.slug)));
    const extra = [...bySlug.entries()]
      .filter(([slug]) => !defaultServicePages.some((d) => d.slug === slug))
      .map(([, d], i) => mergeDefaults(blankService(String(d.slug), defaultServicePages.length + i + 1), d));
    return [...merged, ...extra].sort((a, b) => (orderOf(bySlug, a) - orderOf(bySlug, b)));
  } catch (error) {
    console.error("[sanity] servicePages fetch failed, using defaults", error);
    return defaultServicePages;
  }
}

function orderOf(map: Map<string, Record<string, unknown>>, s: ServicePageData): number {
  const o = map.get(s.slug)?.order;
  return typeof o === "number" ? o : defaultServicePages.findIndex((d) => d.slug === s.slug) + 1 || 999;
}

function blankService(slug: string, n: number): ServicePageData {
  const media = { src: "/images/home/service-bookkeeping.jpg", alt: "", width: 1000, height: 754 };
  const heading = { lead: "", accent: "" };
  return {
    slug, contactService: "Accounting & Bookkeeping", name: slug, number: String(n).padStart(2, "0"),
    seo: { title: "", description: "", keywords: [] },
    hero: { heading, description: "", chips: [], stats: [], image: media },
    overview: { heading, paragraphs: [], whoForHeading: "Who this is for", whoFor: [] },
    included: { heading, description: "", items: [] },
    documents: { heading, description: "", items: [], note: "" },
    toolSlugs: [], faq: [], labels: defaultServiceLabels(slug),
  };
}

export async function getServicePage(slug: string): Promise<ServicePageData | undefined> {
  return (await getServicePages()).find((s) => s.slug === slug);
}
