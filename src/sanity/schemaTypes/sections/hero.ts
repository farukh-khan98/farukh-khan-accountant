import { defineField, defineType } from "sanity";

export const heroSection = defineType({
  name: "heroSection",
  title: "Hero",
  type: "object",
  fields: [
    defineField({ name: "bgImage", title: "Background light-rays image", type: "mediaImage" }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 4 }),
    defineField({ name: "cta", title: "Primary button", type: "cta" }),
    defineField({
      name: "stats",
      type: "array",
      of: [
        defineField({
          name: "stat",
          type: "object",
          fields: [defineField({ name: "value", type: "string" }), defineField({ name: "label", type: "string" })],
          preview: { select: { title: "value", subtitle: "label" } },
        }),
      ],
      validation: (r) => r.max(4),
    }),
    defineField({ name: "portrait", title: "Portrait card image", type: "mediaImage" }),
    defineField({ name: "badge", title: "Name badge", type: "string" }),
    defineField({
      name: "survey",
      title: "Survey card",
      type: "object",
      fields: [
        defineField({ name: "title", type: "string" }),
        defineField({
          name: "rows",
          type: "array",
          of: [
            defineField({
              name: "row",
              type: "object",
              fields: [
                defineField({ name: "label", type: "string" }),
                defineField({ name: "percent", type: "number", validation: (r) => r.min(0).max(100) }),
                defineField({ name: "color", type: "string", description: "Hex color, e.g. #00bf6c" }),
              ],
              preview: { select: { title: "label", subtitle: "percent" } },
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: "chat",
      title: "Chat card",
      type: "object",
      fields: [defineField({ name: "title", type: "string" }), defineField({ name: "message", type: "text", rows: 4 })],
    }),
  ],
});
