import { defineField, defineType } from "sanity";

/**
 * Settings for the private /admin video studio. The document id is `admin.settings` (see structure.ts): ids with a
 * dot are never served to anonymous visitors, so the password and tokens below are only readable by the server.
 */
export const adminSettings = defineType({
  name: "adminSettings",
  title: "Admin settings (/admin)",
  type: "document",
  groups: [
    { name: "login", title: "Login", default: true },
    { name: "youtube", title: "YouTube" },
    { name: "instagram", title: "Instagram" },
    { name: "facebook", title: "Facebook" },
    { name: "posting", title: "Posting" },
  ],
  fields: [
    defineField({
      name: "password",
      title: "Admin password",
      group: "login",
      type: "string",
      description: "The password for farukhkhan.com/admin. Type a new one and Publish: it works at once and signs out every device that was logged in.",
      validation: (r) => r.min(8).warning("Use at least 8 characters."),
    }),
    defineField({
      name: "youtubePrivacy",
      title: "YouTube visibility",
      group: "posting",
      type: "string",
      options: { list: [{ title: "Public", value: "public" }, { title: "Unlisted", value: "unlisted" }, { title: "Private", value: "private" }], layout: "radio" },
      initialValue: "public",
    }),
    defineField({
      name: "defaultHashtags",
      title: "Hashtags added to every post",
      group: "posting",
      type: "string",
      description: "Separated by spaces, e.g. #GST #IncomeTax #Hisar",
    }),
    defineField({ name: "youtubeClientId", title: "Google OAuth client ID", group: "youtube", type: "string", description: "From Google Cloud → APIs & Services → Credentials (Web application). Add this redirect URI: https://farukhkhan.com/api/admin/youtube/callback" }),
    defineField({ name: "youtubeClientSecret", title: "Google OAuth client secret", group: "youtube", type: "string" }),
    defineField({ name: "youtubeRefreshToken", title: "YouTube refresh token", group: "youtube", type: "string", description: "Filled in automatically when you press “Connect YouTube” in /admin. Leave it alone." }),
    defineField({ name: "youtubeChannel", title: "Connected YouTube channel", group: "youtube", type: "string", readOnly: true }),
    defineField({ name: "instagramUserId", title: "Instagram business account ID", group: "instagram", type: "string", description: "Numbers only (starts with 1784…). The Instagram account must be a Business or Creator account linked to a Facebook Page." }),
    defineField({ name: "instagramToken", title: "Instagram access token", group: "instagram", type: "string", description: "Long-lived token with instagram_basic and instagram_content_publish. It expires after about 60 days: paste a new one then." }),
    defineField({ name: "facebookPageId", title: "Facebook Page ID", group: "facebook", type: "string", description: "Numbers only." }),
    defineField({ name: "facebookPageToken", title: "Facebook Page access token", group: "facebook", type: "string", description: "A Page token with pages_manage_posts (a Page token made from a long-lived user token does not expire)." }),
  ],
  preview: { prepare: () => ({ title: "Admin settings (/admin)" }) },
});
