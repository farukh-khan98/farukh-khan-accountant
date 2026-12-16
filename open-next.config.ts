import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default {
  // Prerendered pages are served straight from the static assets (no Next.js render per request), and the
  // cache is checked before the heavy Next.js server is loaded. Without this every page view re-rendered
  // and hit Workers resource limits (error 1102).
  ...defineCloudflareConfig({
    incrementalCache: staticAssetsIncrementalCache,
    enableCacheInterception: true,
  }),
  // .next/cache is cleared first so every build fetches fresh Sanity content (a restored build cache served stale titles).
  // The repo's dev-guard (run first by `npm run cf:build`) scans the folder it is started in, so the inner
  // build skips it: the adapter writes .open-next/.build/*.mjs before building, which the guard would flag.
  buildCommand: "rm -rf .next/cache && ./node_modules/.bin/next build && node scripts/clean-next-trace.mjs",
};
