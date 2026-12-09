import type { AccentHeading, Media } from "@/types/common";

/**
 * Default wording for the Videos pages. Sanity's "Videos page (wording)" overrides it field by field (see getVideosPage).
 */
export const videosData = {
  seo: {
    title: "Videos: Short Hindi Lessons on GST, Tally, TDS & Income Tax | Farukh Khan",
    description:
      "One-minute Hindi videos on GST, Tally, TDS, income tax and accounting by Farukh Khan, an accountant in Hisar, Haryana. Basics to advanced, in series.",
  },
  /** The YouTube channel the videos come from. */
  channel: {
    /** The channel's name on YouTube. */
    name: "Accounting With Farukh",
    /** Shown where YouTube shows the @handle. */
    handle: "Accounting lessons in Hindi",
    /** The test channel for now; switch to the real channel (or its @handle address) when it is live. */
    url: "https://www.youtube.com/channel/UCRONuVK85fRuXlTrAVp25Bg",
    subscribeLabel: "Subscribe",
    tagline: "A new one-minute lesson every day",
    avatar: { src: "/images/about/faq-avatar.png", alt: "", width: 160, height: 213 } satisfies Media,
    photo: { src: "/images/about/portrait.png", alt: "Farukh Khan", width: 1100, height: 1467 } satisfies Media,
    videosLabel: "videos",
    bannerTopics: ["GST", "Tally", "TDS", "Income Tax", "Accounting"],
  },
  tabs: { videos: "Videos", shorts: "Shorts", series: "Series", latest: "Latest videos" },
  shorts: {
    seoTitle: "Shorts: One-Minute Hindi Lessons on GST, Tally & TDS | Farukh Khan",
    seoDescription: "Swipe through one-minute Hindi videos on GST, Tally, TDS, income tax and accounting by Farukh Khan, an accountant in Hisar, Haryana.",
    heading: "Shorts",
    viewAll: "View all",
    close: "Back to videos",
    previous: "Previous video",
    next: "Next video",
    play: "Play",
    details: "Details",
    share: "Share",
    copied: "Copied",
    youtube: "YouTube",
    watchVideos: "Watch videos",
    empty: "No Shorts yet. New one-minute Shorts are on the way, please check back soon.",
  },
  hero: {
    heading: { lead: "Short Videos That Make", accent: "Accounts Easy." } satisfies AccentHeading,
    description: "One-minute lessons in Hindi on GST, Tally, TDS, income tax and accounting. Start with the basics and move up, one series at a time.",
  },
  list: {
    pageSize: 12,
    emptyText: "New videos are on the way. Please check back soon.",
    noResultsText: "No videos match these filters. Try another topic or level.",
    topicLabel: "Topic",
    levelLabel: "Level",
    allLabel: "All",
    loadMoreLabel: "Load More",
    watchLabel: "Watch Video",
    seriesLabel: "Series",
  },
  detail: {
    playLabel: "Play video",
    summaryLabel: "Key points",
    transcriptLabel: "Transcript",
    seriesLabel: "Part of the series",
    episodesLabel: "All episodes",
    watchOnYoutube: "Watch on YouTube",
    upNextLabel: "Up next",
    shareLabel: "Share",
    copiedLabel: "Link copied",
    shortsLabel: "Shorts",
    moreLabel: "...more",
    lessLabel: "Show less",
    backLabel: "All videos",
    privacyNote: "The video loads from YouTube only after you press play.",
  },
};

export type VideosPageData = typeof videosData;
/** What the cards and players need to know about the channel. */
export type VideoChannel = VideosPageData["channel"];
