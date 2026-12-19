// Custom Cloudflare Worker entry: the OpenNext worker plus a cron trigger that posts scheduled /admin videos.
// (Excluded from tsconfig: ./.open-next/worker.js only exists after `opennextjs-cloudflare build`.)
import openNextWorker from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

interface CronEnv {
  CRON_SECRET?: string;
  NEXT_PUBLIC_SITE_URL?: string;
}

interface CronCtx {
  waitUntil(p: Promise<unknown>): void;
}

export default {
  fetch: openNextWorker.fetch,
  /**
   * Every 5 minutes (wrangler.jsonc → triggers.crons): asks the site to post any scheduled video that is due.
   * The job is awaited rather than handed to ctx.waitUntil, because waitUntil work is cut off shortly after the
   * handler returns and posting (Instagram processing, YouTube upload) can take minutes.
   */
  async scheduled(event: { cron?: string }, env: CronEnv, ctx: CronCtx) {
    if (!env.CRON_SECRET) {
      console.error("[cron] CRON_SECRET is not set on the worker; scheduled posting skipped.");
      throw new Error("CRON_SECRET missing");
    }
    const base = env.NEXT_PUBLIC_SITE_URL || "https://farukhkhan.com";
    const req = new Request(`${base}/api/cron/publish`, { headers: { Authorization: `Bearer ${env.CRON_SECRET}` } });
    const res = await openNextWorker.fetch(req, env, ctx);
    const body = await res.text();
    if (body.includes('"checked":0')) return; // nothing was due: keep the logs quiet
    console.log(`[cron] ${event.cron ?? ""} /api/cron/publish -> ${res.status} ${body.slice(0, 500)}`);
    // A failed run shows as an error under Cloudflare > Worker > Cron Events.
    if (res.status >= 400) throw new Error(`Scheduled posting failed: HTTP ${res.status}`);
  },
};
