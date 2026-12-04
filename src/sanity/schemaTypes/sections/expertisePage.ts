import { defineArrayMember, defineField, defineType } from "sanity";

/** Section types for the `expertisePage` document (the /expertise route). */

const image = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: "mediaImage", description });

export const expertiseHeroSection = defineType({
  name: "expertiseHeroSection",
  title: "Expertise hero",
  type: "object",
  fields: [
    image("texture", "Background texture", "Faint leaf shadow. Decorative: leave the alt text empty."),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({ name: "cta", title: "Button", type: "cta" }),
    defineField({
      name: "logos",
      title: "Tool logos on the arc",
      description: "They glide slowly along the arc. Use the tool name as the alt text. Add at least 6 for a full-looking arc.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "toolLogo",
          fields: [image("image", "Logo")],
          preview: { select: { title: "image.alt", media: "image" } },
        }),
      ],
    }),
    defineField({
      name: "usedTools",
      title: "\"Used tools\" notepad",
      type: "object",
      fields: [
        defineField({ name: "title", type: "string" }),
        defineField({
          name: "chips",
          type: "array",
          of: [defineArrayMember({ type: "object", name: "chip", fields: [defineField({ name: "label", type: "string" })], preview: { select: { title: "label" } } })],
        }),
      ],
    }),
  ],
});

export const servicesTabsSection = defineType({
  name: "servicesTabsSection",
  title: "Services (tabs)",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({
      name: "items",
      title: "Services",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "serviceTab",
          fields: [
            defineField({ name: "tab", title: "Tab label", type: "string" }),
            defineField({ name: "number", type: "string" }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3 }),
            defineField({ name: "checklist", title: "Checklist (4 items fit best)", type: "array", of: [{ type: "string" }] }),
            image("image", "Photo (landscape, about 508 x 403)"),
            defineField({ name: "ctaLabel", title: "Button text", type: "string" }),
            defineField({ name: "ctaHref", title: "Button link", type: "string" }),
          ],
          preview: { select: { title: "title", subtitle: "number", media: "image" } },
        }),
      ],
    }),
  ],
});

export const expertiseProcessSection = defineType({
  name: "expertiseProcessSection",
  title: "Process (dark)",
  type: "object",
  fields: [
    image("rays", "Light rays", "Decorative: leave the alt text empty."),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 2 }),
    image("paper", "Paper icon on the path", "Decorative: leave the alt text empty."),
    image("paperBadge", "Small badge on the paper", "Decorative: leave the alt text empty."),
    defineField({
      name: "icons",
      title: "Icons for stops 2, 3 and 4",
      description: "The paper turns into these, one after another, as the line reaches each dot. Decorative: leave the alt text empty.",
      type: "array",
      of: [defineArrayMember({ type: "mediaImage" })],
    }),
    defineField({
      name: "steps",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "processStepItem",
          fields: [
            defineField({ name: "label", type: "string" }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3 }),
          ],
          preview: { select: { title: "title", subtitle: "label" } },
        }),
      ],
    }),
  ],
});

export const notepadFaqSection = defineType({
  name: "notepadFaqSection",
  title: "FAQ (notepad)",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 2 }),
    defineField({
      name: "items",
      title: "Questions",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "notepadQuestion",
          fields: [defineField({ name: "question", type: "string" }), defineField({ name: "answer", type: "text", rows: 6 })],
          preview: { select: { title: "question", subtitle: "answer" } },
        }),
      ],
    }),
    defineField({ name: "footerLink", title: "Link under the answer", type: "cta" }),
  ],
});

export const expertisePageSections = [expertiseHeroSection, servicesTabsSection, expertiseProcessSection, notepadFaqSection];
