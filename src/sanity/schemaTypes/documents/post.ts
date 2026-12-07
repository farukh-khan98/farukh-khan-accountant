import { defineArrayMember, defineField, defineType } from "sanity";

/** A blog article (Insights). Publish it and it appears on /insights and the homepage within seconds. */
export const postDocument = defineType({
  name: "post",
  title: "Insight (blog post)",
  type: "document",
  groups: [
    { name: "content", title: "Article", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({ name: "title", type: "string", group: "content", validation: (r) => r.required().max(120) }),
    defineField({
      name: "slug",
      title: "Web address",
      type: "slug",
      group: "content",
      description: "The page opens at /insights/<this>. Click Generate; change it only before publishing.",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "category",
      type: "reference",
      to: [{ type: "postCategory" }],
      group: "content",
      description: "The small label on the card, and the Filter option. Add or rename categories under \"Insights: categories\".",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "publishedAt",
      title: "Publish date",
      type: "datetime",
      group: "content",
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({
      name: "readTimeMinutes",
      title: "Reading time in minutes (optional)",
      type: "number",
      group: "content",
      description: "Leave empty to calculate it from the article length.",
      validation: (r) => r.min(1).max(120).integer(),
    }),
    defineField({ name: "updatedAt", title: "Last updated (optional)", type: "datetime", group: "content" }),
    defineField({ name: "excerpt", title: "Short summary", type: "text", rows: 3, group: "content", description: "One or two sentences. Used as the Google description unless you set one in the SEO tab.", validation: (r) => r.max(200) }),
    defineField({
      name: "coverImage",
      title: "Cover image",
      type: "mediaImage",
      group: "content",
      description: "Shown on the card and at the top of the article. Use a landscape photo, at least 1200 px wide, and fill the alt text.",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "body",
      title: "Article",
      type: "array",
      group: "content",
      description: "Start with an intro paragraph, then add headings. Headings marked (numbered) get 01., 02. automatically and fill the table of contents.",
      of: [
        defineArrayMember({
          type: "block",
          styles: [
            { title: "Paragraph", value: "normal" },
            { title: "Heading (numbered)", value: "h2" },
            { title: "Heading (no number)", value: "h2plain" },
            { title: "Sub-heading", value: "h3" },
            { title: "Quote", value: "blockquote" },
          ],
          lists: [
            { title: "Bullets", value: "bullet" },
            { title: "Numbered", value: "number" },
          ],
          marks: {
            decorators: [
              { title: "Bold", value: "strong" },
              { title: "Italic", value: "em" },
            ],
            annotations: [
              {
                name: "link",
                type: "object",
                title: "Link",
                fields: [defineField({ name: "href", type: "url", validation: (r) => r.uri({ allowRelative: true, scheme: ["http", "https", "mailto", "tel"] }) })],
              },
            ],
          },
        }),
        defineArrayMember({ type: "mediaImage" }),
        defineArrayMember({
          name: "comparisonTable",
          title: "Comparison table",
          type: "object",
          fields: [
            defineField({ name: "leftHeading", title: "Left column heading", type: "string", validation: (r) => r.required() }),
            defineField({ name: "rightHeading", title: "Right column heading", type: "string", validation: (r) => r.required() }),
            defineField({
              name: "rows",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "row",
                  fields: [defineField({ name: "left", type: "string" }), defineField({ name: "right", type: "string" })],
                  preview: { select: { title: "left", subtitle: "right" } },
                }),
              ],
              validation: (r) => r.required().min(1),
            }),
          ],
          preview: { select: { title: "leftHeading", subtitle: "rightHeading" }, prepare: ({ title, subtitle }) => ({ title: `Table: ${title} vs ${subtitle}` }) },
        }),
        defineArrayMember({
          name: "callout",
          title: "Highlight box",
          type: "object",
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3, validation: (r) => r.required() }),
          ],
          preview: { select: { title: "title", subtitle: "text" }, prepare: ({ title, subtitle }) => ({ title: title || "Highlight box", subtitle }) },
        }),
      ],
      validation: (r) => r.required().min(1),
    }),
    defineField({
      name: "relatedPosts",
      title: "Related articles (optional)",
      type: "array",
      group: "content",
      description: "Pick up to 3 articles to show under this one. Leave empty to show the newest articles of the same category.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "post" }], options: { filter: ({ document }) => ({ filter: "_type == \"post\" && _id != $id", params: { id: String(document._id).replace(/^drafts\./, "") } }) } })],
      validation: (r) => r.max(3).unique(),
    }),
    defineField({
      name: "seo",
      title: "Search engine title & description (optional)",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", type: "string", description: "Leave empty to use the article title." }),
        defineField({ name: "description", type: "text", rows: 3, description: "Leave empty to use the short summary (about 155 characters is ideal)." }),
      ],
    }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: {
    select: { title: "title", subtitle: "category.title", media: "coverImage", date: "publishedAt" },
    prepare: ({ title, subtitle, media, date }) => ({ title, subtitle: [subtitle, date ? String(date).slice(0, 10) : "no date"].join(" · "), media }),
  },
});
