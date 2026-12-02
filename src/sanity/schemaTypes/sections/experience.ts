import { defineField, defineType } from "sanity";

const card = (name: string, title: string, extras: ReturnType<typeof defineField>[] = []) =>
  defineField({
    name,
    title,
    type: "object",
    fields: [
      defineField({ name: "period", title: "Period (shown on mobile timeline)", type: "string" }),
      defineField({ name: "title", type: "string" }),
      defineField({ name: "subtitle", type: "string" }),
      defineField({ name: "description", type: "text", rows: 3 }),
      ...extras,
    ],
  });

export const experienceSection = defineType({
  name: "experienceSection",
  title: "Experience — Where I've kept the books",
  type: "object",
  fields: [
    defineField({ name: "chartImage", title: "Desktop career-chart artwork (SVG)", type: "mediaImage" }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 4 }),
    card("education", "Education card"),
    card("accountant", "Accountant card"),
    card("headOfFinance", "Head of Finance card", [
      defineField({ name: "image", type: "mediaImage" }),
      defineField({ name: "cta", type: "cta" }),
    ]),
  ],
});
