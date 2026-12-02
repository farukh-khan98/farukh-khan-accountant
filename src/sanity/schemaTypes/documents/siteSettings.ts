import { defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({ name: "siteTitle", title: "Site title (SEO)", type: "string" }),
    defineField({ name: "siteDescription", title: "Site description (SEO)", type: "text", rows: 3 }),
    defineField({ name: "logo", title: "Header logo", type: "mediaImage" }),
    defineField({ name: "logoAlt", title: "Logo link label (accessibility)", type: "string" }),
    defineField({
      name: "nav",
      title: "Navigation links",
      type: "array",
      of: [{ type: "cta" }],
    }),
    defineField({ name: "cvLabel", title: "Download CV button text", type: "string" }),
    defineField({ name: "cvHref", title: "Download CV link", type: "string" }),
    defineField({ name: "footerWordmark", title: "Footer wordmark image (SVG)", type: "mediaImage" }),
    defineField({ name: "copyright", type: "string" }),
    defineField({
      name: "ctaBand",
      title: "Blue CTA band (above footer)",
      type: "object",
      fields: [
        defineField({ name: "ringLeft", title: "Decorative ring (left)", type: "mediaImage" }),
        defineField({ name: "ringRight", title: "Decorative ring (right)", type: "mediaImage" }),
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "description", type: "text", rows: 2 }),
        defineField({ name: "primary", title: "Primary button", type: "cta" }),
        defineField({ name: "secondary", title: "WhatsApp button", type: "cta" }),
        defineField({ name: "secondaryIcon", title: "WhatsApp button icon (SVG or PNG)", type: "mediaImage" }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
