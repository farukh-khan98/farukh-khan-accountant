import "server-only";

import { headers } from "next/headers";
import type { SanityClient } from "next-sanity";

/** Hidden form field that people never see: bots fill it in. */
export const HONEYPOT = "website";

/** Most confirmation emails one address can get in 24 hours. */
const MAX_CONFIRMATIONS_PER_DAY = 3;

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/**
 * True when this visitor (IP address) sent too many enquiries in the last minute. The limit itself is set in
 * wrangler.jsonc → ratelimits. It only exists on Cloudflare, so `next dev` never limits. If the limiter breaks,
 * the enquiry is let through: a real visitor matters more, and the daily limit below still protects inboxes.
 */
export async function tooManyFromVisitor(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return false;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const limiter = (getCloudflareContext().env as { CONTACT_RATE_LIMITER?: RateLimiter }).CONTACT_RATE_LIMITER;
    if (!limiter) {
      console.error("[contact] CONTACT_RATE_LIMITER is missing (wrangler.jsonc); submissions per visitor are not limited.");
      return false;
    }
    const ip = (await headers()).get("cf-connecting-ip") ?? "unknown";
    return !(await limiter.limit({ key: `contact:${ip}` })).success;
  } catch (e) {
    console.error("[contact] Rate limit check failed; submission allowed", e);
    return false;
  }
}

/**
 * True when this address may get another confirmation email. Counts the enquiries saved in the last 24 hours,
 * including the one just saved. When the count is unknown no confirmation is sent.
 */
export async function mayConfirm(client: SanityClient, email: string): Promise<boolean> {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
    const count = await client.fetch<number>(
      `count(*[_type == "contactSubmission" && lower(email) == $email && submittedAt > $since])`,
      { email: email.toLowerCase(), since },
      { cache: "no-store" },
    );
    if (count <= MAX_CONFIRMATIONS_PER_DAY) return true;
    console.warn("[contact] Daily confirmation limit reached for this address; confirmation skipped.");
  } catch (e) {
    console.error("[contact] Could not count earlier enquiries; confirmation skipped", e);
  }
  return false;
}
