# 5. Switch from the test accounts to Farukh's accounts

Nothing in the website's code changes. You only replace keys in
[Sanity → Admin settings](https://farukh-khan-accountant.sanity.studio/structure/admin.settings).

## What goes where

| Platform | Field in Sanity | What to put there | Where it comes from |
| --- | --- | --- | --- |
| Facebook | Facebook Page ID | Number of Farukh's Page | [Facebook guide](3-facebook.md), step B6 |
| Facebook | Facebook Page access token | Long-lived token of that Page | [Facebook guide](3-facebook.md), step B6 |
| Instagram | Instagram account ID | Number that starts with 1784 | [Instagram guide](4-instagram.md), step B2 |
| Instagram | Instagram access token | Leave empty | The Facebook token is used |
| YouTube | Nothing to type | | Press **Reconnect YouTube** in /admin |
| Login | Login email, New password | Farukh's own | [Login guide](1-admin-login.md) |

## Do it in this order

1. In `/admin` → **Schedule**, check that nothing is about to be posted. Scheduled videos will go to the new accounts.
2. Prepare Farukh's Instagram account and link it to his Page ([guide 4](4-instagram.md), part A).
3. **With Farukh's Facebook account**, make the Meta app and the token ([guide 3](3-facebook.md), parts A and B).
4. In Sanity, replace the Facebook Page ID and token. **Clear the old Instagram account ID.** Press **Publish**.
5. In `/admin` → **Platforms**, press **Check connection** on Instagram. Paste the new ID in Sanity and publish.
6. Press **Check connection** on all three cards. Read the names: they must be **Farukh's** Page, @name and channel.
7. Publish the Meta app (make it **Live**) ([guide 3](3-facebook.md), part D), otherwise the public cannot see the posts.
8. Post one short video to each platform. Open it on a phone that is not logged in to Farukh's accounts.
9. Remove the test accounts: delete the test Page, the test Instagram account and the test Meta app.

## When keys end

| Key | Ends when | What to do |
| --- | --- | --- |
| Facebook Page token (also Instagram) | No end date if long-lived. Cancelled by a Facebook password change, removing the app, or losing the Page role | New token, [guide 3](3-facebook.md) part B |
| Token that was not made long-lived | After hours, or about 60 days | Same |
| YouTube connection | Access removed, or 6 months unused | **Reconnect YouTube** |

Press **Check connection** once a month, and always after changing a Facebook password.
