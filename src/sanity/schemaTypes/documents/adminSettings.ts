import { defineField, defineType } from "sanity";

/**
 * Settings for the private /admin video studio. The document id is `admin.settings` (see structure.ts): ids with a
 * dot are never served to anonymous visitors, so the tokens below are only readable by the server and by people
 * who are logged in to this Sanity project.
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
      name: "loginEmail",
      title: "Login email",
      group: "login",
      type: "string",
      description: "The email you type at farukhkhan.com/admin. While this is empty, the password alone is enough to sign in. Changing it signs out every device.",
      validation: (r) => r.email().error("Type a full email address."),
    }),
    defineField({
      name: "password",
      title: "New password",
      group: "login",
      type: "string",
      description:
        "Only for setting a new password: type it here and Publish. It works at once and signs out every device. Within about 5 minutes this box empties itself, because the website then keeps only a scrambled copy that nobody can read. An empty box is normal: your password still works.",
      validation: (r) => r.min(12).warning("Use at least 12 characters, and not a password you use elsewhere."),
    }),
    defineField({ name: "passwordChangedAt", title: "Password last changed", group: "login", type: "datetime", readOnly: true }),
    defineField({ name: "passwordHash", title: "Scrambled password (set by the website)", group: "login", type: "string", readOnly: true, hidden: true }),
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
    defineField({ name: "instagramUserId", title: "Instagram account ID", group: "instagram", type: "string", description: "Numbers only (starts with 1784…), not the @name. The Instagram account must be a Business or Creator account linked to the Facebook Page. Tip: fill in the Facebook keys first, then press “Check connection” on the Instagram card in /admin and it shows this ID." }),
    defineField({ name: "instagramToken", title: "Instagram access token (usually empty)", group: "instagram", type: "string", description: "Leave empty to use the Facebook Page access token, which works for the linked Instagram account too. Only fill this in if Instagram needs a different token." }),
    defineField({ name: "facebookPageId", title: "Facebook Page ID", group: "facebook", type: "string", description: "Numbers only." }),
    defineField({ name: "facebookPageToken", title: "Facebook Page access token", group: "facebook", type: "string", description: "A long-lived Page token with pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic and instagram_content_publish. See docs/admin/3-facebook.md for how to get it." }),
  ],
  preview: { prepare: () => ({ title: "Admin settings (/admin)" }) },
});
