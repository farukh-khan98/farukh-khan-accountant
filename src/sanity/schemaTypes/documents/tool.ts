import { defineArrayMember, defineField, defineType } from "sanity";

const ICON_OPTIONS = [
  { title: "GST", value: "gst" },
  { title: "TDS", value: "tds" },
  { title: "Income tax", value: "tax" },
  { title: "Calendar", value: "calendar" },
  { title: "Amount in words", value: "words" },
  { title: "Validator / Shield", value: "shield" },
  { title: "Interest & late fee", value: "clock" },
  { title: "Reconciliation", value: "reconcile" },
  { title: "Tally XML", value: "tally" },
  { title: "Bank statement", value: "bank" },
  { title: "Excel toolkit", value: "excel" },
  { title: "Invoice", value: "invoice" },
  { title: "Depreciation", value: "depreciation" },
];

export const toolDocument = defineType({
  name: "tool",
  title: "Tool",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "string", description: "Route segment under /tools/, e.g. gst-calculator", validation: (r) => r.required() }),
    defineField({ name: "shortDescription", type: "text", rows: 2 }),
    defineField({ name: "icon", type: "string", options: { list: ICON_OPTIONS } }),
    defineField({ name: "badge", title: "Optional badge (e.g. New, Beta)", type: "string" }),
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
    defineField({ name: "lead", type: "text", rows: 3 }),
    defineField({ name: "howItWorks", title: "How it works (steps)", type: "array", of: [{ type: "text" }] }),
    defineField({ name: "formulaText", title: "Formula explanation", type: "text", rows: 3 }),
    defineField({ name: "workedExample", title: "Worked example", type: "text", rows: 4 }),
    defineField({
      name: "faqs",
      title: "FAQs",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "toolFaqItem",
          fields: [
            defineField({ name: "question", type: "string" }),
            defineField({ name: "answer", type: "text", rows: 4 }),
          ],
          preview: { select: { title: "question", subtitle: "answer" } },
        }),
      ],
    }),
    defineField({ name: "relatedSlugs", title: "Related tool slugs", type: "array", of: [{ type: "string" }] }),
    defineField({ name: "ctaText", title: "CTA description", type: "string" }),
    defineField({ name: "ctaLabel", title: "CTA button label", type: "string" }),
    defineField({ name: "updatedAt", title: "Last updated (YYYY-MM-DD)", type: "string" }),
    defineField({
      name: "status",
      type: "string",
      options: { list: [{ title: "Live", value: "live" }, { title: "Hidden", value: "hidden" }], layout: "radio" },
      initialValue: "live",
    }),
    defineField({ name: "usesTaxConfig", title: "Uses tax config rates", type: "boolean", initialValue: false }),
    defineField({ name: "isFileTool", title: "Processes user files locally", type: "boolean", initialValue: false }),
  ],
  preview: { select: { title: "title", subtitle: "slug" } },
});
