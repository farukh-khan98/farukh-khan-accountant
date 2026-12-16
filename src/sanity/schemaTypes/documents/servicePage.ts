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
    { name: "labels", title: "Small texts" },
  ],
  fields: [
    defineField({ name: "name", title: "Short name", type: "string", group: "basics", description: "Used in menus, breadcrumbs and the Other services cards.", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL part", type: "string", group: "basics", description: "The page opens at /services/<this>. Changing it changes the page address, so set up a redirect if the old one was shared.", validation: (r) => r.required().regex(/^[a-z0-9-]+$/, { name: "lowercase letters, numbers and hyphens" }) }),
    defineField({ name: "number", title: "Badge number", type: "string", group: "basics", description: "The small number in the hero badge, e.g. 01." }),
    defineField({ name: "summary", title: "Card summary", type: "string", group: "basics", description: "One short line on the 'Explore other services' cards. Empty = start of the hero text." }),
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
    defineField({
      name: "labels",
      title: "Small texts on the page",
      type: "object",
      group: "labels",
      description: "Buttons, badges and section headings. Empty fields keep the built-in wording.",
      fields: [
        defineField({ name: "breadcrumbServices", title: "Breadcrumb: 'Services'", type: "string" }),
        defineField({ name: "heroBadge", title: "Hero badge text", type: "string" }),
        defineField({ name: "ctaLabel", title: "Main button", type: "string" }),
        defineField({ name: "whatsappLabel", title: "WhatsApp button", type: "string" }),
        defineField({ name: "toolsHeading", title: "Free tools box: heading", type: "string" }),
        defineField({ name: "toolsText", title: "Free tools box: text", type: "string" }),
        defineField({ name: "faqHeading", title: "FAQ heading", type: "accentHeading" }),
        defineField({ name: "faqDescription", title: "FAQ intro", type: "string" }),
        defineField({ name: "faqLinkLabel", title: "FAQ link", type: "string" }),
        defineField({ name: "otherHeading", title: "Other services heading", type: "accentHeading" }),
        defineField({ name: "learnMoreLabel", title: "'Learn more' link", type: "string" }),
      ],
    }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "name", subtitle: "slug" } },
});
