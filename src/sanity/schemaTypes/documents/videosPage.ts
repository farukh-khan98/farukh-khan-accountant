import { defineField, defineType } from "sanity";

/** Short text fields from [name, title, description?] lists, so the long label groups stay readable. */
const strings = (items: Array<[string, string, string?]>) => items.map(([name, title, description]) => defineField({ name, title, type: "string", description }));

/** Wording of the Videos pages: the channel header on /videos, the Shorts player and the labels. The videos themselves are "Video (YouTube)" documents. */
export const videosPage = defineType({
  name: "videosPage",
  title: "Videos page",
  type: "document",
  groups: [
    { name: "header", title: "Top section", default: true },
    { name: "seo", title: "SEO" },
    { name: "shorts", title: "Shorts" },
    { name: "labels", title: "Labels" },
  ],
  fields: [
    defineField({
      name: "seo",
      title: "Search engine title & description (/videos)",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", type: "string", description: "Shown in the browser tab and Google results (about 60 characters)." }),
        defineField({ name: "description", type: "text", rows: 3, description: "Shown under the title in Google results (about 155 characters)." }),
      ],
    }),
    defineField({
      name: "channel",
      title: "Channel header",
      type: "object",
      group: "header",
      description: "The top of /videos, laid out like a YouTube channel page.",
      fields: [
        defineField({ name: "name", title: "Channel name", type: "string", description: "Also shown under every video title." }),
        defineField({ name: "handle", title: "Line under the name", type: "string", description: "e.g. the @handle or a short tagline. The number of videos is added after it." }),
        defineField({ name: "url", title: "YouTube channel link", type: "url", description: "Where the Subscribe button goes, e.g. https://www.youtube.com/@yourhandle" }),
        defineField({ name: "subscribeLabel", title: "Subscribe button text", type: "string" }),
        defineField({ name: "tagline", title: "Banner text", type: "string", description: "Large text on the blue banner (hidden on phones)." }),
        defineField({ name: "bannerTopics", title: "Banner topic chips", type: "array", of: [{ type: "string" }], validation: (r) => r.max(8) }),
        defineField({ name: "photo", title: "Channel photo (big circle)", type: "mediaImage" }),
        defineField({ name: "avatar", title: "Small round picture beside each video", type: "mediaImage", description: "Decorative: the channel name is always written next to it." }),
        defineField({ name: "videosLabel", title: "Word after the video count", type: "string", description: "e.g. \"videos\" (3 videos)." }),
      ],
    }),
    defineField({
      name: "hero",
      title: "Description",
      type: "object",
      group: "header",
      fields: [defineField({ name: "description", type: "text", rows: 3, description: "Two lines at most under the channel name." })],
    }),
    defineField({
      name: "tabs",
      title: "Tab names",
      type: "object",
      group: "header",
      fields: strings([
        ["videos", "Videos tab"],
        ["shorts", "Shorts tab"],
        ["series", "Series tab and heading"],
        ["latest", "Video list heading (for screen readers)"],
      ]),
    }),
    defineField({
      name: "shorts",
      title: "Shorts",
      type: "object",
      group: "shorts",
      fields: [
        ...strings([
          ["seoTitle", "Search engine title (/videos/shorts)"],
          ["heading", "Heading"],
          ["viewAll", "\"View all\" link"],
          ["empty", "Text when there are no Shorts yet"],
          ["watchVideos", "Button when there are no Shorts"],
          ["close", "Back button (for screen readers)"],
          ["previous", "Previous button (for screen readers)"],
          ["next", "Next button (for screen readers)"],
          ["details", "Details button"],
          ["share", "Share button"],
          ["copied", "After copying the link"],
          ["youtube", "YouTube button"],
        ]),
        defineField({ name: "seoDescription", title: "Search engine description (/videos/shorts)", type: "text", rows: 3 }),
      ],
    }),
    defineField({
      name: "list",
      title: "Video list",
      type: "object",
      group: "labels",
      fields: [
        defineField({ name: "pageSize", title: "Videos shown at first and per \"Load more\" click", type: "number", validation: (r) => r.min(4).max(48).integer() }),
        ...strings([
          ["emptyText", "Text when there are no videos"],
          ["noResultsText", "Text when the filters match nothing"],
          ["allLabel", "\"All\" chip"],
          ["topicLabel", "Topic chips group (for screen readers)"],
          ["levelLabel", "Level chips group (for screen readers)"],
          ["loadMoreLabel", "\"Load more\" button"],
          ["watchLabel", "Card link prefix (for screen readers)", "e.g. \"Watch Video\"."],
        ]),
      ],
    }),
    defineField({
      name: "detail",
      title: "Video page",
      type: "object",
      group: "labels",
      fields: strings([
        ["playLabel", "Play button (for screen readers)"],
        ["upNextLabel", "\"Up next\" heading"],
        ["shareLabel", "Share button"],
        ["copiedLabel", "After copying the link"],
        ["shortsLabel", "Shorts button (on a Short's page)"],
        ["watchOnYoutube", "YouTube button"],
        ["moreLabel", "Open description"],
        ["lessLabel", "Close description"],
        ["summaryLabel", "Key points heading"],
        ["transcriptLabel", "Transcript heading"],
        ["backLabel", "Back link (series pages)"],
        ["privacyNote", "Privacy note"],
      ]),
    }),
  ],
  preview: { prepare: () => ({ title: "Videos page" }) },
});
