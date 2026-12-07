import type { PortableTextBlock } from "next-sanity";
import type { AccentHeading, Cta, Media } from "./common";

/** What a blog card needs. */
export interface PostSummary {
  title: string;
  slug: string;
  /** Small pill on the card, e.g. "GST" */
  category: string;
  /** Position of the category in the Filter menu (from Sanity) */
  categoryOrder?: number;
  excerpt?: string;
  image: Media;
  /** ISO date */
  publishedAt: string;
  /** Minutes */
  readTime: number;
}

export interface PostDetail extends PostSummary {
  body: PortableTextBlock[];
  updatedAt?: string;
  /** Articles picked by hand in Sanity (otherwise the page picks by category) */
  relatedPosts?: PostSummary[];
  seo?: { title?: string; description?: string };
}

export interface InsightsPageData {
  seo: { title: string; description: string };
  hero: {
    /** Faint texture behind the heading (decorative) */
    texture: Media;
    heading: AccentHeading;
    description: string;
    cta: Cta;
  };
  list: {
    readMoreLabel: string;
    /** Articles per page */
    pageSize: number;
    emptyText: string;
    searchLabel: string;
    searchPlaceholder: string;
    allLabel: string;
    noResultsText: string;
    loadMoreLabel: string;
    filterLabel: string;
  };
  detail: {
    tocLabel: string;
    /** First entry of the table of contents (the opening paragraphs) */
    introLabel: string;
    shareLabel: string;
    copyLabel: string;
    copiedLabel: string;
    minutesLabel: string;
    /** Spoken name of a share button: "Share on" + network */
    shareOnLabel: string;
    relatedHeading: AccentHeading;
    relatedDescription: string;
    newsletter: {
      title: string;
      placeholder: string;
      button: string;
      sendingLabel: string;
      successMessage: string;
      invalidMessage: string;
      errorMessage: string;
    };
  };
}
