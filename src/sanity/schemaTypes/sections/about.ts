import { defineField, defineType } from "sanity";

export const aboutSection = defineType({
  name: "aboutSection",
  title: "About — Books that reconcile",
  type: "object",
  fields: [
    defineField({ name: "bgImage", title: "Background light-rays image", type: "mediaImage" }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "intro", type: "text", rows: 3, description: "Wrap text in **double asterisks** to make it bold." }),
    defineField({ name: "photo", type: "mediaImage" }),
    defineField({ name: "body", type: "text", rows: 3 }),
    defineField({
      name: "points",
      type: "array",
      of: [
        defineField({
          name: "point",
          type: "object",
          fields: [
            defineField({
              name: "icon",
              type: "string",
              options: { list: ["countdown", "clock", "report"], layout: "radio" },
              initialValue: "countdown",
            }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 2 }),
          ],
          preview: { select: { title: "title", subtitle: "text" } },
        }),
      ],
    }),
  ],
});
