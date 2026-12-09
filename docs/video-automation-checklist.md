# Video automation: what is built and what the team still has to do

## Built in the website (this repo, uncommitted)
- Sanity types `video` and `videoSeries` (Studio menu: "Videos (YouTube)", "Video series"). **The hosted Studio needs a redeploy before editors see them.**
- Pages `/videos`, `/videos/series/[slug]`, `/videos/[slug]` (click-to-load youtube-nocookie player, key points, transcript, related videos).
- SEO: `VideoObject` JSON-LD, sitemap entries, unique title/description per video (override in the SEO tab).
- Secured webhook `POST /api/revalidate` (header `Authorization: Bearer <REVALIDATE_SECRET>` or `x-revalidate-secret`). Set `REVALIDATE_SECRET` in `.env.local` and in the host's environment; without it the route answers 503.
- Until the first video exists the pages show "New videos are on the way" and `/videos` is left out of the sitemap.

## Fields the automation must write to a `video` document (match on `youtubeId`, never create twice)
`youtubeId` (11 chars), `title`, `slug.current`, `description`, `publishedAt`, `level` (basic/intermediate/advanced), `topics` (Tally, GST, TDS, Income Tax, Accounting), optional `series` (reference), `episode`, `durationSeconds`, `summary`, `transcript`, `featured`, `dayType` (weekly-update / basics / complex-question). The picture comes from the YouTube ID, so no thumbnail is stored. Use `_id = "video-<youtubeId>"` to make duplicates impossible. After writing, call the revalidate webhook.

## Sync script (built): `npm run sync:videos`
Reads the channel's RSS feed (falls back to the Data API if `YOUTUBE_API_KEY` is set), creates `video-<youtubeId>` documents only when missing (no duplicates, hand edits never overwritten), then calls the revalidate webhook. Add `--dry` to preview. Needs in `.env.local`: `YOUTUBE_CHANNEL_ID`, `NEXT_PUBLIC_SITE_URL`, `REVALIDATE_SECRET`, `SANITY_API_WRITE_TOKEN`. New videos get level "basic" and topics guessed from the title: fix them in Sanity. Scheduled every 15 minutes in Make (RSS feed > Tools "Set variable" videoId > HTTP POST to Sanity `data/mutate`, using `createIfNotExists` with `_id = video-<youtubeId>`), with the Sanity write token stored as a Make connection restricted to `https://ck4bd83a.api.sanity.io`. Keep the Make scenario or the script, not both. A third Make step should POST to `/api/revalidate` with the secret once the site is live. A GitHub Actions schedule was drafted as an alternative but is not part of this branch.

## Needs an account or a decision (not code)
- [ ] Google Cloud project + YouTube Data API key (read-only) on the TEST channel; real channel only after the 7-day trial passes.
- [ ] Create the test YouTube channel and its playlists (one per series).
- [ ] Choose and host the automation (n8n or Make); keep `SANITY_API_WRITE_TOKEN` and `REVALIDATE_SECRET` in its secret store only.
- [ ] Telegram bot + approval message (Approve / Reject with reason / Skip), approval step before the YouTube upload.
- [ ] Failure alerts and a manual re-sync.
- [ ] Later (after the trial): `/admin` panel with login, review queue and PWA push.
- [ ] Decide with Farukh: a "Videos" link in the header, the Hindi page wording in `src/data/videos.ts`, and whether to seed clearly marked sample videos.
