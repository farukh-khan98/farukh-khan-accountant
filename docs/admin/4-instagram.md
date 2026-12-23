# 4. Instagram

Videos are posted as **Reels**. Instagram needs its own **account ID**, but uses the same token as Facebook.
**(Not tried yet with a real account.)**

## A. Prepare the account (before making the Facebook token)

1. In the Instagram app: profile → menu → **Account type and tools** → **Switch to professional account**.
   Choose **Business** (or Creator). A private account becomes public when you do this.
2. Connect it to the Facebook Page: profile → **Edit profile** → **Page** → **Connect or create** → log in to Facebook → choose the Page → **Connect**.

## B. Get the ID and save it

1. Do [3. Facebook](3-facebook.md) first, including pasting the two Facebook keys.
2. In `farukhkhan.com/admin` → **Platforms**, press **Check connection** on the **Instagram** card.
   It shows the linked account and its ID, a long number that starts with 1784.
3. Paste that number in Sanity → Admin settings → **Instagram** tab → **Instagram account ID**.
4. Leave **Instagram access token** empty. The website then uses the Facebook Page token.
5. Press **Publish**, then **Check connection** again. It should be green and show the right @name.

## Limits set by Instagram

- Length from 3 seconds to 15 minutes, up to 300 MB. A vertical (9:16) video looks best.
- Instagram limits how many posts can be made this way in 24 hours. Its pages name both 50 and 100, so stay under 50.
- Posting can take several minutes, because Instagram processes the video first.

## If it does not work

- "No Instagram account was found on your Facebook Page": do part A, then make a new Facebook token, and choose the Instagram account in the Facebook window.
- "missing instagram_content_publish": make a new token with all five permissions.
- "expired or was cancelled": make a new Facebook token. Replacing it in the Facebook tab fixes both platforms.
