# Set up this project on your own accounts

This guide is written so that you can give it to an AI coding assistant (Claude Code, Cursor and so on) together with
the repository, and it can do most of the work with you.

**Message to paste to the AI:**

> Read `AGENTS.md` and `docs/SETUP.md`, then set this project up on my own accounts, one step at a time. Ask me for the
> values in "What to decide first". Never ask me to paste a password, key or token into the chat: tell me where to type it.

## Rules for the AI

- Never print, commit or repeat a secret. `.env.local` stays out of git. `.env.production` and `wrangler.jsonc` are
  committed, so only public values go there.
- The person signs in, accepts terms, enters verification codes and pastes keys and tokens themselves.
- Ask before creating accounts, deploying, or posting anything to a social network.
- **Nothing may point at the original owner's accounts when you finish.** Work through step 2 completely.

## What you get

A Next.js website with Sanity as the CMS, hosted on Cloudflare Workers, with a contact form (Resend) and a private
video studio at `/admin` that uploads to Cloudinary and posts to YouTube, Instagram and Facebook on a schedule.

## What to decide first

Your domain (a `workers.dev` address works for testing), site name, the email that receives enquiries, phone, address,
and a short name for the Cloudflare Worker and the Sanity Studio.

## Accounts

| Account | Needed for | Required |
| --- | --- | --- |
| GitHub | your copy of the code | yes |
| Sanity | content and admin settings | yes |
| Cloudflare | hosting and the scheduler | yes |
| Cloudinary | video storage | for `/admin` |
| Resend (and a domain you verify there) | contact form email | for the contact form |
| Google Cloud + a YouTube channel | YouTube posting | optional |
| Facebook account, Facebook Page, Instagram Business or Creator account, Meta developer app | Facebook and Instagram posting | optional |

## 1. Install

Use Node 22 (latest 22.x).

```bash
npm ci
```

`npm run dev`, `build` and `deploy` first run a malware guard (`scripts/guard.mjs`). If it blocks, read its message.
Do not remove it.

## 2. Replace the original owner's values

| File | Change |
| --- | --- |
| `wrangler.jsonc` | `name`, `services[0].service` (same as `name`), `routes` (your domain, or delete for `workers.dev`), all `vars` |
| `.env.production` | Sanity project ID and dataset, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GTM_ID` (yours, or remove it) |
| `sanity.cli.ts` | `projectId`, `studioHost`; **delete** the `deployment.appId` block |
| `src/components/admin/ui.tsx` | `ADMIN_SETTINGS_URL` (your Studio address) |
| `next.config.ts` | the `www` redirect at the end of `redirects()` |
| `worker.ts`, `src/lib/contactEmails.ts`, `src/lib/sendEmail.ts` | site address, logo URL, fallback email |
| `src/data/`, `src/app/(site)/privacy-policy/page.tsx`, `src/lib/seo.ts`, `src/lib/tools/dates.ts`, `public/` | name, email, phone, address, images, legal text |
| `src/sanity/schemaTypes/documents/adminSettings.ts` | domain names in field descriptions |

Then search for anything left over:

```bash
git grep -niE "farukh|8cv9t1ef"
```

## 3. Sanity

1. Create a project and a dataset named `production` at <https://www.sanity.io/manage>.
2. Create an API token with **Editor** rights. It is `SANITY_API_WRITE_TOKEN`.
3. Copy `.env.example` to `.env.local` and fill it in. For `ADMIN_SESSION_SECRET` and `CRON_SECRET` use two different
   long random strings (`openssl rand -hex 32`).
4. Fill the content, after step 2 so that your own text is uploaded:

```bash
npm run seed
```

Then run `seed:about`, `seed:contact`, `seed:expertise`, `seed:services`, `seed:insights`, `seed:articles` and
`seed:tools` the same way. Read a script first: the articles are the original owner's writing.

5. Publish the Studio:

```bash
SANITY_STUDIO_HOSTED=1 npx sanity deploy
```

**Known problem:** this can fail with `createTar(...).pipe is not a function` (the `tar` override in `package.json`).
In `node_modules/@sanity/cli/dist/actions/deploy/deployStudio.js`, temporarily wrap the `createTar(...)` result in
`Readable.fromWeb(...)` (import `Readable` from `node:stream`), deploy, then run `npm ci` to undo it.

## 4. Cloudinary

Copy the cloud name, API key and API secret into `.env.local` (`CLOUDINARY_*`).

## 5. Resend

Verify your domain, create an API key (`RESEND_API_KEY`), and set `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL` in
`wrangler.jsonc` and `.env.local`. See [the contact email guide](admin/6-contact-email.md).

## 6. Run locally

```bash
npm run dev
```

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local`, then sign in at `http://localhost:3000/admin`.

## 7. Deploy to Cloudflare

```bash
npx wrangler login
```

```bash
npm run deploy
```

Then add each secret. The command asks for the value, so it never appears in the chat or your shell history:

```bash
npx wrangler secret put SANITY_API_WRITE_TOKEN
```

Do the same for `ADMIN_SESSION_SECRET`, `CRON_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET` and `RESEND_API_KEY`.

Now set the live login in your Studio → **Admin settings** → **Login** ([guide](admin/1-admin-login.md)).
If Cloudflare also builds from GitHub, check that build separately; this guide only covers `npm run deploy`.

## 8. Social accounts

Do these after the site is live. The guides show the original owner's addresses: use yours.

1. **YouTube**: [guide](admin/2-youtube.md), including "Only if you use a new Google Cloud project". The redirect
   address is `https://<your-domain>/api/admin/youtube/callback`.
2. **Facebook**: [guide](admin/3-facebook.md).
3. **Instagram**: [guide](admin/4-instagram.md).

## Admin video studio: what must work

The complete setup includes `/admin`, not only the public website. Details are in the "Admin video studio" section of
`README.md`.

| Part | Needs |
| --- | --- |
| Sign in | email and password in Studio → Admin settings, `ADMIN_SESSION_SECRET` |
| Upload videos and thumbnails | `CLOUDINARY_*` |
| Video library, schedule, results | `SANITY_API_WRITE_TOKEN` |
| Scheduled posting | `CRON_SECRET` and the cron trigger in `wrangler.jsonc` (every 5 minutes, live site only) |
| Posting | the social keys from step 8 |
| Default hashtags, YouTube visibility | Studio → Admin settings → Posting |

## 9. Check

- `npm test`, `npm run typecheck` and `npm run build` pass.
- Sign in at `/admin`, upload a video, schedule it a few minutes ahead and see that the scheduler picks it up.
- `/admin` → **Platforms** → **Check connection** is green for each platform. Meta must say the token has no end date.
- With the owner's yes, post one short vertical video with a 1080x1920 thumbnail to test accounts.
- `git grep` from step 2 finds nothing of the original owner's, and `git status` shows no secret file.
