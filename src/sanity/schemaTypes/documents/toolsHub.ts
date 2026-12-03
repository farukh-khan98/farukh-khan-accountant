import { defineArrayMember, defineField, defineType } from "sanity";

export const toolsHub = defineType({
  name: "toolsHub",
  title: "Tools hub (/tools)",
  type: "document",
  fields: [
    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      fields: [
        defineField({ name: "title", type: "string" }),
        defineField({ name: "description", type: "text", rows: 3 }),
      ],
    }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "intro", type: "text", rows: 3 }),
    defineField({
      name: "trustChips",
      title: "Trust chips",
      type: "array",
      of: [{ type: "string" }],
    }),
    defineField({
      name: "groups",
      title: "Tool groups",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "toolGroup",
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "description", type: "text", rows: 2 }),
            defineField({ name: "toolSlugs", title: "Tool slugs", type: "array", of: [{ type: "string" }] }),
          ],
          preview: { select: { title: "title", subtitle: "description" } },
        }),
      ],
    }),
    defineField({
      name: "faqs",
      title: "Hub FAQs",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "hubFaqItem",
          fields: [
            defineField({ name: "question", type: "string" }),
            defineField({ name: "answer", type: "text", rows: 4 }),
          ],
          preview: { select: { title: "question", subtitle: "answer" } },
        }),
      ],
    }),
    defineField({ name: "disclaimer", type: "text", rows: 3 }),
    defineField({ name: "heroTexture", title: "Hero texture", type: "mediaImage" }),
    defineField({ name: "heroRays", title: "Hero rays", type: "mediaImage" }),
  ],
  preview: { prepare: () => ({ title: "Tools hub" }) },
});
