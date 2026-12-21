import { defineField, defineType } from "sanity";

/** A video in the /admin studio. Created and updated by the admin pages; ids look like `admin.video.<uuid>` (private). */
export const adminVideo = defineType({
  name: "adminVideo",
  title: "Admin videos",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string" }),
    defineField({ name: "caption", type: "text", rows: 4 }),
    defineField({ name: "tags", type: "array", of: [{ type: "string" }] }),
    defineField({
      name: "channels",
      title: "Post to",
      type: "array",
      of: [{ type: "string" }],
      options: { list: [{ title: "YouTube", value: "youtube" }, { title: "Instagram", value: "instagram" }, { title: "Facebook", value: "facebook" }] },
    }),
    defineField({ name: "customThumbnail", title: "Custom thumbnail", type: "url", readOnly: true }),
    defineField({ name: "youtubeShort", title: "Post to YouTube as a Short", type: "boolean", initialValue: false }),
    defineField({ name: "status", type: "string", readOnly: true }),
    defineField({ name: "scheduledAt", type: "datetime", readOnly: true }),
    defineField({ name: "publishedAt", type: "datetime", readOnly: true }),
    defineField({ name: "fileName", type: "string", readOnly: true }),
    defineField({ name: "publicId", type: "string", readOnly: true }),
    defineField({ name: "videoUrl", type: "url", readOnly: true }),
    defineField({ name: "bytes", type: "number", readOnly: true }),
    defineField({ name: "duration", type: "number", readOnly: true }),
    defineField({ name: "width", type: "number", readOnly: true }),
    defineField({ name: "height", type: "number", readOnly: true }),
    defineField({ name: "attempts", type: "number", readOnly: true }),
    defineField({ name: "claimedAt", type: "datetime", readOnly: true }),
    defineField({
      name: "results",
      type: "array",
      readOnly: true,
      of: [
        {
          type: "object",
          fields: [
            { name: "channel", type: "string" },
            { name: "status", type: "string" },
            { name: "remoteId", type: "string" },
            { name: "url", type: "string" },
            { name: "error", type: "text" },
            { name: "at", type: "datetime" },
          ],
        },
      ],
    }),
  ],
  preview: { select: { title: "title", subtitle: "status" } },
});
