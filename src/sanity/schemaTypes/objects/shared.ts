import { defineField, defineType } from "sanity";

export const accentHeading = defineType({
  name: "accentHeading",
  title: "Heading",
  type: "object",
  description: "Bold lead text plus an italic accent. Use a new line for a forced line break on desktop.",
  fields: [
    defineField({ name: "lead", title: "Bold text", type: "text", rows: 2, validation: (r) => r.required() }),
    defineField({ name: "accent", title: "Italic accent", type: "text", rows: 2 }),
  ],
  preview: { select: { title: "lead", subtitle: "accent" } },
});

export const cta = defineType({
  name: "cta",
  title: "Button / link",
  type: "object",
  fields: [
    defineField({ name: "label", type: "string", validation: (r) => r.required() }),
    defineField({ name: "href", title: "Link", type: "string", validation: (r) => r.required() }),
  ],
  preview: { select: { title: "label", subtitle: "href" } },
});

/** Image with required alt text. */
export const mediaImage = defineType({
  name: "mediaImage",
  title: "Image",
  type: "image",
  options: { hotspot: true },
  fields: [defineField({ name: "alt", title: "Alt text", type: "string", description: "Describe the image. Leave empty for purely decorative images." })],
});
