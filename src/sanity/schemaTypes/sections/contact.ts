import { defineField, defineType } from "sanity";

export const contactSection = defineType({
  name: "contactSection",
  title: "Contact — Let's talk numbers",
  type: "object",
  fields: [
    defineField({ name: "bgImage", title: "Background light-rays image", type: "mediaImage" }),
    defineField({ name: "heading", type: "accentHeading" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({
      name: "details",
      type: "array",
      of: [
        defineField({
          name: "detail",
          type: "object",
          fields: [
            defineField({ name: "type", type: "string", options: { list: ["email", "linkedin", "location"], layout: "radio" } }),
            defineField({ name: "label", type: "string" }),
            defineField({ name: "value", type: "string" }),
            defineField({ name: "href", type: "string" }),
          ],
          preview: { select: { title: "label", subtitle: "value" } },
        }),
      ],
    }),
    defineField({ name: "serviceOptions", title: "Service dropdown options", type: "array", of: [{ type: "string" }] }),
    defineField({
      name: "form",
      title: "Form text",
      type: "object",
      options: { collapsible: true, collapsed: true },
      fields: [
        ["nameLabel", "Full name label"],
        ["emailLabel", "Email label"],
        ["serviceLabel", "Service label"],
        ["servicePlaceholder", "Service placeholder"],
        ["messageLabel", "Message label"],
        ["submitLabel", "Submit button text"],
        ["sendingLabel", "Submit button text while sending"],
        ["successMessage", "Success message"],
        ["errorMessage", "Server error message"],
        ["invalidMessage", "Validation summary message"],
        ["nameError", "Name error"],
        ["emailError", "Email error"],
        ["serviceError", "Service error"],
        ["messageError", "Message error"],
      ].map(([name, title]) => defineField({ name, title, type: "string" })),
    }),
  ],
});
