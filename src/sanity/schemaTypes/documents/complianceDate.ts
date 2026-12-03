import { defineField, defineType } from "sanity";

export const complianceDate = defineType({
  name: "complianceDate",
  title: "Compliance due date",
  type: "document",
  fields: [
    defineField({ name: "id", type: "string" }),
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "form", type: "string" }),
    defineField({
      name: "category",
      type: "string",
      options: { list: ["GST", "TDS", "Income tax", "ROC", "PF/ESI", "Other"] },
    }),
    defineField({ name: "appliesTo", type: "string" }),
    defineField({ name: "dueDate", title: "Due date (YYYY-MM-DD)", type: "string", validation: (r) => r.required() }),
    defineField({ name: "period", type: "string" }),
    defineField({ name: "extendedTo", title: "Extended to (YYYY-MM-DD)", type: "string" }),
    defineField({ name: "notes", type: "text", rows: 2 }),
    defineField({ name: "source", type: "url" }),
  ],
  preview: { select: { title: "title", subtitle: "dueDate" } },
});
