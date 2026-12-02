import { defineField, defineType } from "sanity";

export const servicesSection = defineType({
  name: "servicesSection",
  title: "Services — End-to-end accounting",
  type: "object",
  fields: [
    defineField({ name: "ringImage", title: "Decorative ring image", type: "mediaImage" }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({ name: "cta", type: "cta" }),
    defineField({
      name: "items",
      title: "Service cards",
      type: "array",
      of: [
        defineField({
          name: "service",
          type: "object",
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3 }),
            defineField({ name: "image", type: "mediaImage" }),
          ],
          preview: { select: { title: "title", media: "image" } },
        }),
      ],
    }),
  ],
});
