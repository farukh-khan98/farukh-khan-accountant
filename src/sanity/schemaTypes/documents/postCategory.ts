import { defineField, defineType } from "sanity";

/** A topic for Insights articles (GST, TDS...). It is the label on each card and an option in the "Filter" menu. */
export const postCategory = defineType({
  name: "postCategory",
  title: "Insight category",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", description: "e.g. GST, TDS, Bookkeeping.", validation: (r) => r.required().max(30) }),
    defineField({ name: "order", title: "Order in the Filter menu", type: "number", initialValue: 100, description: "Smaller numbers come first." }),
  ],
  orderings: [{ title: "Menu order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "order" }, prepare: ({ title, subtitle }) => ({ title, subtitle: subtitle != null ? `Order ${subtitle}` : undefined }) },
});
