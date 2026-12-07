import { defineField, defineType } from "sanity";

/** Email addresses collected by the "Subscribe Our Newsletter" box on article pages. */
export const newsletterSubscriber = defineType({
  name: "newsletterSubscriber",
  title: "Newsletter subscribers",
  type: "document",
  readOnly: true,
  fields: [defineField({ name: "email", type: "string" }), defineField({ name: "subscribedAt", type: "datetime" })],
  preview: { select: { title: "email", subtitle: "subscribedAt" } },
});
