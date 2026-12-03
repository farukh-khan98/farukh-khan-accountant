import { defineField, defineType } from "sanity";

export const aboutPage = defineType({
  name: "aboutPage",
  title: "About page",
  type: "document",
  groups: [
    { name: "seo", title: "SEO", default: true },
    { name: "hero", title: "Hero" },
    { name: "story", title: "Story" },
    { name: "learning", title: "Learning" },
    { name: "expertise", title: "Expertise" },
    { name: "process", title: "Process" },
    { name: "trust", title: "Trust" },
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
    defineField({ name: "hero", type: "aboutHeroSection", group: "hero" }),
    defineField({ name: "ticker", type: "tickerSection", group: "hero" }),
    defineField({ name: "story", type: "storySection", group: "story" }),
    defineField({ name: "learning", type: "learningSection", group: "learning" }),
    defineField({ name: "expertise", type: "expertiseSection", group: "expertise" }),
    defineField({ name: "process", type: "processSection", group: "process" }),
    defineField({ name: "trust", type: "trustSection", group: "trust" }),
    defineField({ name: "faq", type: "faqSection", group: "faq" }),
  ],
  preview: { prepare: () => ({ title: "About page" }) },
});
