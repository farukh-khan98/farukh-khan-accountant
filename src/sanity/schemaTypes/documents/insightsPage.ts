import { defineField, defineType } from "sanity";

/** Wording and settings of the /insights list page and the article pages. The articles themselves are "Insight (blog post)" documents. */
export const insightsPage = defineType({
  name: "insightsPage",
  title: "Insights page",
  type: "document",
  groups: [
    { name: "seo", title: "SEO", default: true },
    { name: "list", title: "List page" },
    { name: "detail", title: "Article page" },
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
    defineField({
      name: "hero",
      title: "Top section",
      type: "object",
      group: "list",
      fields: [
        defineField({ name: "texture", title: "Background texture", type: "mediaImage", description: "Faint decorative picture behind the heading." }),
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({ name: "description", type: "text", rows: 3 }),
        defineField({ name: "cta", title: "Button", type: "cta" }),
      ],
    }),
    defineField({
      name: "list",
      title: "Article list",
      type: "object",
      group: "list",
      fields: [
        defineField({ name: "readMoreLabel", title: "\"Read more\" link text", type: "string" }),
        defineField({ name: "pageSize", title: "Articles shown at first and per \"Load more\" click", type: "number", validation: (r) => r.min(3).max(30).integer() }),
        defineField({ name: "emptyText", title: "Text when there are no articles", type: "string" }),
        defineField({ name: "searchLabel", title: "Search box label (for screen readers)", type: "string" }),
        defineField({ name: "searchPlaceholder", title: "Search box text", type: "string" }),
        defineField({ name: "allLabel", title: "\"All\" filter text", type: "string" }),
        defineField({ name: "noResultsText", title: "Text when search finds nothing", type: "string" }),
        defineField({ name: "filterLabel", title: "Filter button text", type: "string" }),
        defineField({ name: "loadMoreLabel", title: "\"Load more\" button text", type: "string" }),
      ],
    }),
    defineField({
      name: "detail",
      title: "Article page text",
      type: "object",
      group: "detail",
      fields: [
        defineField({ name: "tocLabel", title: "Table of contents title", type: "string" }),
        defineField({ name: "introLabel", title: "First contents entry", type: "string", description: "The link to the opening paragraphs, e.g. \"Introduction\"." }),
        defineField({ name: "shareLabel", title: "Share title", type: "string" }),
        defineField({ name: "copyLabel", title: "Copy-link button text", type: "string" }),
        defineField({ name: "copiedLabel", title: "After copying", type: "string" }),
        defineField({ name: "minutesLabel", title: "Reading time text", type: "string", description: "Appears after the number, e.g. \"Min\"." }),
        defineField({ name: "shareOnLabel", title: "Share button label (for screen readers)", type: "string", description: "e.g. \"Share on\" (the network name is added after it)." }),
        defineField({ name: "relatedHeading", title: "Related articles heading", type: "accentHeading" }),
        defineField({ name: "relatedDescription", type: "text", rows: 2 }),
        defineField({
          name: "newsletter",
          title: "Newsletter box",
          type: "object",
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "placeholder", title: "Email box text", type: "string" }),
            defineField({ name: "button", title: "Button text", type: "string" }),
            defineField({ name: "sendingLabel", type: "string" }),
            defineField({ name: "successMessage", type: "string" }),
            defineField({ name: "invalidMessage", type: "string" }),
            defineField({ name: "errorMessage", type: "string" }),
          ],
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Insights page" }) },
});
