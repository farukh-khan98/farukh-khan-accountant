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
        ["phoneLabel", "Phone number label"],
        ["serviceLabel", "Service label"],
        ["servicePlaceholder", "Service placeholder"],
        ["messageLabel", "Message label"],
        ["submitLabel", "Submit button text"],
        ["sendingLabel", "Submit button text while sending"],
        ["successMessage", "Success message"],
        ["errorMessage", "Server error message"],
        ["invalidMessage", "Validation summary message"],
        ["namePlaceholder", "Name box hint text"],
        ["emailPlaceholder", "Email box hint text"],
        ["phonePlaceholder", "Phone box hint text"],
        ["messagePlaceholder", "Message box hint text"],
        ["nameError", "Name error"],
        ["emailError", "Email error"],
        ["phoneError", "Phone error"],
        ["serviceError", "Service error"],
        ["messageError", "Message error"],
      ].map(([name, title]) => defineField({ name, title, type: "string" })),
    }),
    defineField({
      name: "help",
      title: "\"We're here to help\" cards",
      type: "object",
      fields: [
        defineField({ name: "heading", type: "accentHeading" }),
        defineField({
          name: "cards",
          type: "array",
          of: [
            defineField({
              name: "card",
              type: "object",
              fields: [
                defineField({ name: "image", title: "Illustration", type: "mediaImage", description: "Upload at 2x size (shown at half its pixel width) so it stays sharp on retina screens." }),
                defineField({ name: "label", type: "string", description: "Small grey title, e.g. Email." }),
                defineField({ name: "value", type: "text", rows: 3, description: "The main text, e.g. the email address or a sentence." }),
                defineField({ name: "href", title: "Link (optional)", type: "string", description: "Makes the whole card clickable: mailto:you@site.com, tel:+91..., or https://wa.me/91..." }),
              ],
              preview: { select: { title: "label", subtitle: "value", media: "image" } },
            }),
          ],
          validation: (r) => r.max(4),
        }),
      ],
    }),
  ],
});
