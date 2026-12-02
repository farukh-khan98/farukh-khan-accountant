import { defineField, defineType } from "sanity";

export const toolsSection = defineType({
  name: "toolsSection",
  title: "Tools — What I work in every day",
  type: "object",
  fields: [
    defineField({ name: "ringImage", title: "Decorative ring image (672×672 SVG)", type: "mediaImage" }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({
      name: "groups",
      type: "array",
      validation: (r) => r.max(2),
      of: [
        defineField({
          name: "group",
          type: "object",
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "background", title: "Card background overlay", type: "mediaImage" }),
            defineField({ name: "tone", type: "string", options: { list: ["solid", "glass"], layout: "radio" }, initialValue: "solid" }),
            defineField({
              name: "chips",
              type: "array",
              of: [
                defineField({
                  name: "chip",
                  type: "object",
                  fields: [
                    defineField({ name: "label", type: "string" }),
                    defineField({ name: "x", title: "X position (% of card)", type: "number", validation: (r) => r.min(0).max(100) }),
                    defineField({ name: "y", title: "Y position (% of card)", type: "number", validation: (r) => r.min(0).max(100) }),
                    defineField({ name: "rotate", title: "Rotation (deg)", type: "number", initialValue: 0 }),
                  ],
                  preview: { select: { title: "label" } },
                }),
              ],
            }),
          ],
          preview: { select: { title: "title", subtitle: "tone" } },
        }),
      ],
    }),
  ],
});
