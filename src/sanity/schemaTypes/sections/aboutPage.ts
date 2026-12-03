import { defineArrayMember, defineField, defineType } from "sanity";

/** Section types for the `aboutPage` document (the /about route). */

const image = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: "mediaImage", description });

export const aboutHeroSection = defineType({
  name: "aboutHeroSection",
  title: "About hero",
  type: "object",
  fields: [
    image("texture", "Background texture", "Soft ledger numbers behind the hero. Decorative: leave the alt text empty."),
    image("rays", "Light rays (top right)", "Decorative: leave the alt text empty."),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 4 }),
    defineField({ name: "cta", title: "Button", type: "cta" }),
    image("portrait", "Portrait (transparent PNG)"),
    image("arrow", "Arrow doodle", "Decorative: leave the alt text empty."),
    defineField({
      name: "experience",
      title: "Experience card",
      type: "object",
      fields: [
        defineField({ name: "label", type: "string" }),
        defineField({ name: "value", type: "string" }),
        defineField({ name: "text", type: "string" }),
      ],
    }),
    defineField({
      name: "current",
      title: "\"Currently\" card",
      type: "object",
      fields: [
        defineField({ name: "label", type: "string" }),
        defineField({ name: "title", type: "string" }),
        defineField({ name: "text", type: "string" }),
      ],
    }),
  ],
});

export const tickerSection = defineType({
  name: "tickerSection",
  title: "Skills ticker",
  type: "object",
  fields: [
    defineField({ name: "items", title: "Items", type: "array", of: [{ type: "string" }] }),
    image("star", "Star between items", "Decorative: leave the alt text empty."),
  ],
});

export const storySection = defineType({
  name: "storySection",
  title: "Story",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "quote", type: "text", rows: 4 }),
    defineField({ name: "body", type: "text", rows: 4 }),
    defineField({ name: "whyLabel", title: "\"The why\" note", type: "string" }),
    defineField({ name: "howLabel", title: "\"The how\" note", type: "string" }),
    image("whyArrow", "\"The why\" arrow", "Decorative: leave the alt text empty."),
    image("howArrow", "\"The how\" arrow", "Decorative: leave the alt text empty."),
    defineField({ name: "signature", title: "Signature (handwritten)", type: "string" }),
    defineField({ name: "role", title: "Line under the signature", type: "string" }),
    image("photo", "Photo (shown tilted in a card)"),
  ],
});

export const learningSection = defineType({
  name: "learningSection",
  title: "Learning",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({
      name: "cards",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "learningCard",
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3 }),
            image("image", "Photo"),
            defineField({
              name: "imagePosition",
              title: "Photo position",
              type: "string",
              options: { list: [{ title: "Top", value: "top" }, { title: "Bottom", value: "bottom" }], layout: "radio" },
              initialValue: "top",
            }),
          ],
          preview: { select: { title: "title", media: "image" } },
        }),
      ],
    }),
  ],
});

export const expertiseSection = defineType({
  name: "expertiseSection",
  title: "Expertise",
  type: "object",
  fields: [
    image("image", "Photo"),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({
      name: "items",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "expertiseItem",
          fields: [
            defineField({ name: "number", type: "string" }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3 }),
          ],
          preview: { select: { title: "title", subtitle: "number" } },
        }),
      ],
    }),
  ],
});

export const processSection = defineType({
  name: "processSection",
  title: "Process",
  type: "object",
  fields: [
    image("rays", "Light rays (top left)", "Decorative: leave the alt text empty."),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    image("triangle", "Triangle artwork (SVG)", "Decorative: leave the alt text empty."),
    defineField({
      name: "steps",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "processStep",
          fields: [
            defineField({ name: "number", type: "string" }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3 }),
            image("icon", "Icon on the triangle (white SVG)", "Decorative: leave the alt text empty."),
          ],
          preview: { select: { title: "title", subtitle: "number" } },
        }),
      ],
    }),
  ],
});

export const trustSection = defineType({
  name: "trustSection",
  title: "Trust & Innovaft",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({
      name: "values",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "trustValue",
          fields: [defineField({ name: "title", type: "string" }), defineField({ name: "text", type: "text", rows: 2 })],
          preview: { select: { title: "title", subtitle: "text" } },
        }),
      ],
    }),
    defineField({
      name: "learn",
      title: "Innovaft card",
      type: "object",
      fields: [
        image("logo", "Innovaft logo"),
        defineField({ name: "eyebrow", type: "string" }),
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "text", type: "text", rows: 4 }),
        defineField({ name: "cta", title: "Button", type: "cta" }),
        defineField({ name: "link", title: "Link at the bottom of the envelope", type: "cta" }),
      ],
    }),
  ],
});

export const faqSection = defineType({
  name: "faqSection",
  title: "FAQ",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({
      name: "badge",
      title: "\"Still curious?\" pill",
      type: "object",
      fields: [
        image("avatar", "Avatar"),
        defineField({ name: "text", type: "string" }),
        defineField({ name: "linkLabel", type: "string" }),
        defineField({ name: "href", title: "Link", type: "string" }),
      ],
    }),
    defineField({
      name: "items",
      title: "Questions",
      type: "array",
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
});

export const aboutPageSections = [
  aboutHeroSection,
  tickerSection,
  storySection,
  learningSection,
  expertiseSection,
  processSection,
  trustSection,
  faqSection,
];
