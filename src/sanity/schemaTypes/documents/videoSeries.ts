import { defineField, defineType } from "sanity";

/** A series of videos (a YouTube playlist): "Tally Prime Basics to Advanced", "GST Basics"... */
export const videoSeries = defineType({
  name: "videoSeries",
  title: "Video series",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required().max(80) }),
    defineField({
      name: "slug",
      title: "Web address",
      type: "slug",
      description: "The series opens at /videos/series/<this>. Click Generate; change it only before publishing.",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({ name: "description", type: "text", rows: 3, description: "One or two sentences about what the series covers.", validation: (r) => r.max(300) }),
    defineField({
      name: "level",
      type: "string",
      options: {
        list: [
          { title: "Basic", value: "basic" },
          { title: "Intermediate", value: "intermediate" },
          { title: "Advanced", value: "advanced" },
        ],
        layout: "radio",
      },
      initialValue: "basic",
    }),
    defineField({ name: "order", title: "Order on the Videos page", type: "number", initialValue: 100, description: "Smaller numbers come first." }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "level" } },
});
