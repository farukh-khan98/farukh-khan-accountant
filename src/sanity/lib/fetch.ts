import { homeData } from "@/data/home";
import type { HomePageData, SiteSettings } from "@/types/home";
import { isSanityConfigured } from "../env";
import { sanityFetch } from "./live";
import { mergeDefaults } from "./merge";
import { HOME_QUERY, SITE_QUERY } from "./queries";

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
