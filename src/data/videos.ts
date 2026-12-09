import type { AccentHeading, Cta, Media } from "@/types/common";

/**
 * Wording for the Videos pages. Not editable in Sanity yet (only the videos and series are); change it here.
 * The hero reuses the Insights hero look and its texture picture.
 */
export const videosData = {
  seo: {
    title: "Videos: Short Hindi Lessons on GST, Tally, TDS & Income Tax | Farukh Khan",
    description:
      "One-minute Hindi videos on GST, Tally, TDS, income tax and accounting by Farukh Khan, an accountant in Hisar, Haryana. Basics to advanced, in series.",
  },
  hero: {
    texture: { src: "/images/insights/hero-bg.jpg", alt: "", width: 1536, height: 1024 } satisfies Media,
    heading: { lead: "Short Videos That Make", accent: "Accounts Easy." } satisfies AccentHeading,
    description: "One-minute lessons in Hindi on GST, Tally, TDS, income tax and accounting. Start with the basics and move up, one series at a time.",
    cta: { label: "Watch Latest Videos", href: "#videos" } satisfies Cta,
  },
  list: {
    pageSize: 9,
    emptyText: "New videos are on the way. Please check back soon.",
    noResultsText: "No videos match these filters. Try another topic or level.",
    topicLabel: "Topic",
    levelLabel: "Level",
    allLabel: "All",
    loadMoreLabel: "Load More",
    watchLabel: "Watch Video",
    seriesHeading: { lead: "Learn Step By Step,", accent: "Series" } satisfies AccentHeading,
    seriesDescription: "Follow a series from the first episode to the last.",
  },
  detail: {
    playLabel: "Play video",
    summaryLabel: "Key points",
    transcriptLabel: "Transcript",
    seriesLabel: "Part of the series",
    episodesLabel: "All episodes",
    watchOnYoutube: "Watch on YouTube",
    relatedHeading: { lead: "More", accent: "Videos" } satisfies AccentHeading,
    relatedDescription: "Keep learning with these short lessons.",
    backLabel: "All videos",
    privacyNote: "The video loads from YouTube only after you press play.",
  },
};
