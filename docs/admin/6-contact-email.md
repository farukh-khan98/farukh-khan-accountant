# 6. Contact form email

Every enquiry from the website is saved in Sanity and emailed to **one address**. The visitor gets a confirmation email.

## Change who receives the enquiries

This setting is in the website's code, so a developer changes it:

1. Open `wrangler.jsonc` and change `CONTACT_TO_EMAIL` to the new address.
2. Merge the change into `main` on GitHub. That puts it live automatically. (Or run `npm run deploy`.)
3. Send a test message from the contact page and check the inbox, also the spam folder.

New newsletter subscribers are reported to the same address.

`CONTACT_FROM_EMAIL` is the sender. It must stay on a domain verified in Resend (`farukhkhan.com`), otherwise no email goes out.

The repository is public, so use an address that may be seen by anyone.
