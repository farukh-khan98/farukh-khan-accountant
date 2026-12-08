import { defineField, defineType } from "sanity";

/** The /contact page: heading, contact details and the enquiry form (this used to be a section on every page). */
export const contactPage = defineType({
  name: "contactPage",
  title: "Contact page",
  type: "document",
  groups: [
    { name: "seo", title: "SEO", default: true },
    { name: "content", title: "Content" },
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
    defineField({ name: "contact", title: "Contact content", type: "contactSection", group: "content" }),
    defineField({
      name: "thankYou",
      title: "Thank you page (after the form is sent)",
      type: "object",
      group: "content",
      fields: [
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "description", type: "text", rows: 3 }),
        defineField({ name: "buttonLabel", title: "Back to homepage button text", type: "string" }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Contact page" }) },
});
