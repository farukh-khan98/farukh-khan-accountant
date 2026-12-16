import { defineArrayMember, defineField, defineType } from "sanity";

const strings = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: "array", of: [{ type: "string" }], description });

/** One document per service page (/services/<slug>). Anything left empty falls back to the built-in text. */
export const servicePage = defineType({
  name: "servicePage",
  title: "Service page",
  type: "document",
  groups: [
    { name: "basics", title: "Basics", default: true },
    { name: "seo", title: "SEO" },
    { name: "hero", title: "Hero" },
    { name: "overview", title: "Overview" },
    { name: "included", title: "What's included" },
    { name: "documents", title: "Documents" },
    { name: "faq", title: "FAQs" },
  ],
  fields: [
    defineField({ name: "name", title: "Short name", type: "string", group: "basics", description: "Used in menus, breadcrumbs and the Other services cards.", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL part", type: "string", group: "basics", description: "The page opens at /services/<this>. Changing it changes the page address, so set up a redirect if the old one was shared.", validation: (r) => r.required().regex(/^[a-z0-9-]+$/, { name: "lowercase letters, numbers and hyphens" }) }),
    defineField({ name: "order", title: "Order", type: "number", group: "basics", description: "Lower numbers come first in lists." }),
    defineField({
      name: "contactService",
      title: "Contact form option",
      type: "string",
      group: "basics",
      description: "Pre-selects this option when someone clicks 'Get help with this'. Must match an option in the contact form.",
      options: {
        list: [
          "Income Tax Return (ITR) Filing",
          "GST Registration & Filing",
          "TDS Filing & Compliance",
          "Accounting & Bookkeeping",
        ],
      },
    }),
    defineField({ name: "toolSlugs", title: "Related free tools (slugs)", type: "array", of: [{ type: "string" }], group: "basics", description: "For example gst-calculator." }),

    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", type: "string", description: "Shown in Google and the browser tab. About 60 characters." }),
        defineField({ name: "description", type: "text", rows: 3, description: "About 155 characters." }),
        strings("keywords", "Keywords"),
      ],
    }),

    defineField({
      name: "hero",
      title: "Hero",
      type: "object",
      group: "hero",
      fields: [
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "description", type: "text", rows: 3 }),
        strings("chips", "Floating chips", "Four short labels around the picture."),
        defineField({
          name: "stats",
          title: "Three facts under the hero",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              name: "stat",
              fields: [defineField({ name: "value", type: "string" }), defineField({ name: "label", type: "string" })],
              preview: { select: { title: "value", subtitle: "label" } },
            }),
          ],
        }),
        defineField({ name: "image", type: "mediaImage", description: "Leave empty to keep the built-in picture." }),
      ],
    }),

    defineField({
      name: "overview",
      title: "Overview",
      type: "object",
      group: "overview",
      fields: [
        defineField({ name: "heading", type: "accentHeading" }),
        strings("paragraphs", "Paragraphs"),
        defineField({ name: "whoForHeading", title: "'Who this is for' heading", type: "string" }),
        strings("whoFor", "Who this is for"),
      ],
    }),

    defineField({
      name: "included",
      title: "What's included",
      type: "object",
      group: "included",
      fields: [
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "description", type: "text", rows: 2 }),
        defineField({
          name: "items",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              name: "includedItem",
              fields: [defineField({ name: "title", type: "string" }), defineField({ name: "text", type: "text", rows: 3 })],
              preview: { select: { title: "title", subtitle: "text" } },
            }),
          ],
        }),
      ],
    }),

    defineField({
      name: "documents",
      title: "Documents needed",
      type: "object",
      group: "documents",
      fields: [
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "description", type: "text", rows: 2 }),
        strings("items", "Documents"),
        defineField({ name: "note", type: "text", rows: 2 }),
      ],
    }),

    defineField({
      name: "faq",
      title: "FAQs",
      type: "array",
      group: "faq",
      of: [
        defineArrayMember({
          type: "object",
          name: "faqItem",
          fields: [defineField({ name: "question", type: "string" }), defineField({ name: "answer", type: "text", rows: 4 })],
          preview: { select: { title: "question", subtitle: "answer" } },
        }),
      ],
    }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "name", subtitle: "slug" } },
});
