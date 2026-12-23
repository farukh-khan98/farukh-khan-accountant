# 3. Facebook

The website needs two things: the **Page ID** and a **Page access token** (a long key that lets it post on the Page).
The same token is used for Instagram, so do this guide first. Allow about 30 minutes.
Making the Page and part A (steps 1 to 5) were tried in December 2026. **The rest was not tried yet.**

## Before you start

- A normal personal Facebook account. Facebook allows one personal account per person, in their **real name**.
  Do not make a second one or a test name: if Facebook disables it, the app and the token stop working too.
- A **Facebook Page** on which that account has full control. Videos go to the Page, not to the personal profile.
- If Instagram will be used too, first do part A of [4. Instagram](4-instagram.md), so that one token covers both.

## A. Make the Meta app (once)

1. Go to <https://developers.facebook.com> with that Facebook account, press **Get Started** and register as a developer.
   It checks your phone and email.
2. Go to <https://developers.facebook.com/apps/creation/>. Give the app a name, for example "Farukh Khan video posting",
   and a contact email that somebody reads.
3. **Use cases**: choose **Content management** on the left and tick both
   **Manage messaging & content on Instagram** and **Manage everything on your Page**.
4. **Business**: choose **I don't want to connect a business portfolio yet**.
5. Press **Next** until the overview, read the terms, press **Create app** and type your Facebook password again.
6. In the app, open **Use cases** and customize both. Make sure these five permissions are added:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`.
   For Instagram choose the setup with **Facebook Login**.

The person who makes the token must have a role in this app (the creator has one). Then, by Meta's rules, no App Review is needed.

## B. Make the token

1. Open the [Graph API Explorer](https://developers.facebook.com/tools/explorer) and choose your app at the top right.
2. Under **Permissions**, add the five permissions above.
3. Generate a **user** token. In the Facebook window, choose your Page **and** your Instagram account.
4. This token lasts only an hour or two, so make it long-lived. Open it in the
   [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken) and press **Extend Access Token**.
   If that button is not there, ask a developer to use Meta's
   [long-lived token request](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived).
5. Go back to the Explorer, paste the long-lived token into the token box, type
   `YOUR_PAGE_ID?fields=name,access_token` as the request and press **Submit**. The Page ID is shown in the Facebook window
   of step 3, under the Page name. (`me/accounts` also lists Pages, but it can come back empty for a Page that belongs to a
   business portfolio.)
6. Copy from the answer:
   - `id`: this is the **Page ID**;
   - `access_token`: this is the **Page access token**.

Take the token from step 6, not the one from step 3 or 4. Only the Page token has no end date.

## C. Give them to the website

1. Open [Admin settings in Sanity](https://farukh-khan-accountant.sanity.studio/structure/admin.settings) → **Facebook** tab.
2. Paste the **Facebook Page ID** and the **Facebook Page access token**. Press **Publish**.
3. In `farukhkhan.com/admin` → **Platforms**, press **Check connection** on the Facebook card.

| Answer | Meaning |
| --- | --- |
| Green | The keys are right. |
| "belongs to … not to the Page ID" | You pasted the personal token, or the wrong Page ID. Repeat B5 and B6. |
| "missing a permission" or "it is missing …" | Repeat part B with all five permissions. |
| "stops working on (date)" | The token was not long-lived. Repeat B4 to B6. |
| "expired or was cancelled" | Make a new token (part B). |

## D. Make the posts public

While the Meta app is in **Development** mode (the dashboard shows **Unpublished**), posts it makes can be seen only by people with a role in the app.
That is good for testing. For real posts, make the app **Live**: open **Publish** in its dashboard. Meta asks for a few details first
(app icon, category, contact email, terms and privacy links). The website's privacy page is `https://farukhkhan.com/privacy-policy`.
Meta may also ask for a verified business portfolio before publishing, so start this early. **(Not tried yet.)**

## When does the token end?

A long-lived Page token has no end date, but Facebook cancels it if the person who made it changes their Facebook password,
removes the app, or loses their role on the Page. Facebook does not send a warning. If posting fails, press **Check connection**,
and make a new token (part B) if it asks for one.
