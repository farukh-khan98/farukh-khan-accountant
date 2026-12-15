import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  ...defineCloudflareConfig(),
  // The repo's dev-guard (run first by `npm run cf:build`) scans the folder it is started in, so the inner
  // build skips it: the adapter writes .open-next/.build/*.mjs before building, which the guard would flag.
  buildCommand: "./node_modules/.bin/next build && node scripts/clean-next-trace.mjs",
};
