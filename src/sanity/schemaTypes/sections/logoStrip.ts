import { defineField, defineType } from "sanity";

export const logoStripSection = defineType({
  name: "logoStripSection",
  title: "Logo strip",
  type: "object",
  fields: [defineField({ name: "logos", type: "array", of: [{ type: "mediaImage" }] })],
});
