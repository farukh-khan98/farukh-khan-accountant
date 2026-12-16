import { defineField, defineType } from "sanity";

export const expertisePage = defineType({
  name: "expertisePage",
  title: "Services page (/services)",
  type: "document",
  groups: [
    { name: "seo", title: "SEO", default: true },
    { name: "hero", title: "Hero" },
    { name: "services", title: "Services" },
    { name: "process", title: "Process" },
    { name: "faq", title: "FAQ" },
  ],
  fields: [
    defineField({
      name: "seo",
      title: "Search engine title & description",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", type: "string", description: "Shown in the browser tab and Google results (about 60 characters)." }),
        defineField({ name: "description", type: "text", rows: 3, description: "Shown under the title in Google results (about 155 characters)." }),
      ],
    }),
    defineField({ name: "hero", type: "expertiseHeroSection", group: "hero" }),
    defineField({ name: "services", type: "servicesTabsSection", group: "services" }),
    defineField({ name: "process", type: "expertiseProcessSection", group: "process" }),
    defineField({ name: "faq", type: "notepadFaqSection", group: "faq" }),
  ],
  preview: { prepare: () => ({ title: "Services page (/services)" }) },
});
