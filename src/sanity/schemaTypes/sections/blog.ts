import { defineField, defineType } from "sanity";

export const blogSection = defineType({
  name: "blogSection",
  title: "Blog — Notes from the ledger",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 2 }),
    defineField({ name: "cta", type: "cta" }),
    defineField({ name: "readMoreLabel", title: "\"Read more\" link text", type: "string" }),
    defineField({
      name: "posts",
      title: "Featured posts",
      type: "array",
      of: [
        defineField({
          name: "post",
          type: "object",
          fields: [
            defineField({ name: "tag", type: "string" }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "href", type: "string" }),
            defineField({ name: "image", type: "mediaImage" }),
          ],
          preview: { select: { title: "title", subtitle: "tag", media: "image" } },
        }),
      ],
    }),
  ],
});
