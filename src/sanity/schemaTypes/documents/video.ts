import { defineField, defineType } from "sanity";

/**
 * One YouTube video shown on /videos. The automation creates these from new uploads (matched on `youtubeId`, so a video is
 * never added twice); they can also be added by hand. Only YouTube is embedded: no video files are stored on the site.
 */
export const videoDocument = defineType({
  name: "video",
  title: "Video (YouTube)",
  type: "document",
  groups: [
    { name: "content", title: "Video", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "youtubeId",
      title: "YouTube video ID",
      type: "string",
      group: "content",
      description: "The 11 characters after v= in the YouTube link (youtube.com/watch?v=THIS). Never paste the whole link.",
      validation: (r) => r.required().regex(/^[A-Za-z0-9_-]{11}$/, { name: "YouTube video ID" }).error("A YouTube video ID is exactly 11 letters, digits, - or _."),
    }),
    defineField({
      name: "format",
      title: "Type",
      type: "string",
      group: "content",
      options: {
        list: [
          { title: "Video (wide, shown in the Videos grid)", value: "video" },
          { title: "Short (vertical, shown under Shorts)", value: "short" },
        ],
        layout: "radio",
      },
      initialValue: "video",
      description: "The automation sets this from YouTube (a Short's link is youtube.com/shorts/...). Change it if it guessed wrong.",
      validation: (r) => r.required(),
    }),
    defineField({ name: "title", type: "string", group: "content", validation: (r) => r.required().max(120) }),
    defineField({
      name: "slug",
      title: "Web address",
      type: "slug",
      group: "content",
      description: "The page opens at /videos/<this>. Click Generate; change it only before publishing.",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({ name: "description", type: "text", rows: 4, group: "content", description: "Shown under the video and used as the Google description unless you set one in the SEO tab. Cite the notification number and date if the video is about one.", validation: (r) => r.required().max(500) }),
    defineField({ name: "summary", title: "Summary / key points (optional)", type: "text", rows: 6, group: "content", description: "Written summary of the video. One key point per line works well." }),
    defineField({ name: "transcript", title: "Transcript (optional)", type: "text", rows: 8, group: "content", description: "Shown in a collapsed box under the video and helps search engines." }),
    defineField({
      name: "publishedAt",
      title: "Publish date",
      type: "datetime",
      group: "content",
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({ name: "durationSeconds", title: "Length in seconds (optional)", type: "number", group: "content", description: "e.g. 60 for a one-minute video. Used for Google video search.", validation: (r) => r.min(1).max(14400).integer() }),
    defineField({ name: "series", type: "reference", to: [{ type: "videoSeries" }], group: "content", description: "Optional. The playlist this video belongs to." }),
    defineField({ name: "episode", title: "Episode number (optional)", type: "number", group: "content", description: "Position inside the series: 1, 2, 3...", validation: (r) => r.min(1).max(999).integer() }),
    defineField({
      name: "level",
      type: "string",
      group: "content",
      options: {
        list: [
          { title: "Basic", value: "basic" },
          { title: "Intermediate", value: "intermediate" },
          { title: "Advanced", value: "advanced" },
        ],
        layout: "radio",
      },
      initialValue: "basic",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "topics",
      type: "array",
      group: "content",
      of: [{ type: "string" }],
      options: {
        list: [
          { title: "Tally", value: "Tally" },
          { title: "GST", value: "GST" },
          { title: "TDS", value: "TDS" },
          { title: "Income Tax", value: "Income Tax" },
          { title: "Accounting", value: "Accounting" },
        ],
      },
      description: "Used by the topic filter on the Videos page.",
      validation: (r) => r.unique().max(5),
    }),
    defineField({
      name: "dayType",
      title: "Weekly slot",
      type: "string",
      group: "content",
      options: {
        list: [
          { title: "Weekly update", value: "weekly-update" },
          { title: "Basics", value: "basics" },
          { title: "Complex question", value: "complex-question" },
        ],
      },
    }),
    defineField({ name: "featured", type: "boolean", group: "content", initialValue: false, description: "Featured videos are shown first on the Videos page." }),
    defineField({
      name: "seo",
      title: "Search engine title & description (optional)",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", type: "string", description: "Leave empty to use the video title." }),
        defineField({ name: "description", type: "text", rows: 3, description: "Leave empty to use the description (about 155 characters is ideal)." }),
      ],
    }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: {
    select: { title: "title", format: "format", level: "level", series: "series.title", date: "publishedAt" },
    prepare: ({ title, format, level, series, date }) => ({ title, subtitle: [format === "short" ? "Short" : "Video", series, level, date ? String(date).slice(0, 10) : "no date"].filter(Boolean).join(" · ") }),
  },
});
