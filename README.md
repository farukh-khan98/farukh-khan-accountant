This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Cloudflare

The site runs on Cloudflare Workers through [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare).

```bash
npx wrangler login      # once
npm run preview         # build and run in the local Workers runtime
npm run deploy          # build and deploy to Cloudflare
```

Settings live in `wrangler.jsonc`. Set the secrets once with `npx wrangler secret put <NAME>` for:
`SANITY_API_WRITE_TOKEN` and `RESEND_API_KEY`. Plain values (`NEXT_PUBLIC_SANITY_PROJECT_ID`,
`NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`, `NEXT_PUBLIC_SITE_URL`) go in a
`.env.production` file (committed, public values only), because `NEXT_PUBLIC_*` values are baked in during the build.

## Contact form emails

Each contact form submission is saved in Sanity and sends two emails through Resend: the enquiry to the owner and a
confirmation to the visitor. The designs are in `src/lib/contactEmails.ts`.

`CONTACT_TO_EMAIL` is the address that receives enquiries (and new newsletter subscriber notices). To change it:

- **Live site**: edit `CONTACT_TO_EMAIL` under `vars` in `wrangler.jsonc`, then run `npm run deploy`.
- **Your computer**: edit `CONTACT_TO_EMAIL` in `.env.local`, then restart `npm run dev`.

`CONTACT_FROM_EMAIL` is the sender and must be on a domain verified in Resend (`farukhkhan.com`).

The Sanity dataset is public, so visitor data is saved under IDs with a dot (`contact.…`, `newsletter.…`): Sanity only
shows those to logged-in users and the server's token. Keep the dot.

Spam protection (`src/lib/contactProtection.ts`): a hidden field that only bots fill in, services limited to the
dropdown options, 3 submissions a minute per visitor (`ratelimits` in `wrangler.jsonc`, only active on Cloudflare), and
3 confirmation emails a day per address. Past the daily limit the enquiry still reaches the owner.

## Admin video studio (`/admin`)

Private page to upload several videos, schedule them, and post them to YouTube, Instagram and Facebook.
Modelled on the "marketing" automation in the Hoslip repo.

- **Login**: password set in Sanity Studio → *Admin settings* (type it, press Publish; every device is signed out).
  `ADMIN_PASSWORD` is only a fallback while that field is empty.
- **Where things live**: video files in Cloudinary (the browser uploads straight to it), the library, schedule and
  results in Sanity documents `admin.video.<id>`, settings in `admin.settings`. Ids with a dot are never served to
  anonymous visitors, so the password and social tokens stay private.
- **Worker secrets** (`npx wrangler secret put <NAME>`): `SANITY_API_WRITE_TOKEN` (already), `CLOUDINARY_CLOUD_NAME`,
  `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CRON_SECRET` (any long random string), optional
  `ADMIN_SESSION_SECRET`.
- **Scheduling**: `worker.ts` adds a cron trigger (every 5 minutes, see `wrangler.jsonc`) that calls
  `/api/cron/publish`, which posts every scheduled video that is due. It retries a failed video once, then marks it Failed.
- **YouTube**: create a Google Cloud OAuth client (Web), enable *YouTube Data API v3*, add the redirect URI
  `https://farukhkhan.com/api/admin/youtube/callback`, put the client ID and secret in *Admin settings*, then press
  **Connect YouTube** in `/admin`. Set the consent screen to *In production* or the token expires after 7 days.
- **Instagram / Facebook**: paste the Instagram business account ID + long-lived token and the Facebook Page ID +
  Page token into *Admin settings* (Instagram tokens expire after about 60 days).
