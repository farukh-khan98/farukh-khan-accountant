import { aboutData } from "@/data/about";
import { contactData } from "@/data/contact";
import { expertiseData } from "@/data/expertise";
import { homeData } from "@/data/home";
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
import type { ComplianceDateEntry, TaxConfig, ToolDoc, ToolsHubData } from "@/types/tools";
import { isSanityConfigured } from "../env";
import { sanityFetch } from "./live";
import { mergeDefaults } from "./merge";
import {
  ABOUT_QUERY,
  CONTACT_QUERY,
  COMPLIANCE_DATES_QUERY,
  HOME_QUERY,
  SITE_QUERY,
  TAX_CONFIG_QUERY,
  TOOLS_HUB_QUERY,
  TOOLS_LIST_QUERY,
  TOOL_BY_SLUG_QUERY, EXPERTISE_QUERY } from "./queries";

/** Homepage content: Sanity first, falling back field-by-field to `src/data/home.ts`. */
export async function getHomePage(): Promise<HomePageData> {
  "use cache";

  if (!isSanityConfigured) return homeData;
  try {
    const { data: doc } = await sanityFetch({ query: HOME_QUERY });
    return mergeDefaults(homeData, doc);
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
