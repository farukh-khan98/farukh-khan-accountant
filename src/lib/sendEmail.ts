import "server-only";

export const escapeHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Line breaks and other control characters become a space: they must never reach a subject or header. */
export const oneLine = (v: string) => v.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").replace(/ {2,}/g, " ").trim();

interface EmailOptions {
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

/** Where contact form and newsletter emails for the owner go: CONTACT_TO_EMAIL (see README, "Contact form emails"). */
export const ownerEmail = () => process.env.CONTACT_TO_EMAIL || "farukh.innovaft@gmail.com";

/**
 * Sends one email through Resend's REST API (no extra package).
 * Without a verified domain Resend only allows the fallback sender below, and only to the Resend account's own address.
 * Returns true when Resend accepted the email, false when it is not configured or failed (the reason is logged).
 */
export async function sendEmail(opts: EmailOptions & { to: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Farukh Khan Website <onboarding@resend.dev>",
        to: [oneLine(opts.to)],
        ...(opts.replyTo ? { reply_to: oneLine(opts.replyTo) } : {}),
        subject: oneLine(opts.subject),
        html: opts.html,
        text: opts.text,
      }),
      signal: AbortSignal.timeout(10_000), // a stuck email must not keep the visitor waiting on "Sending…"
    });
    if (!res.ok) console.error("[email] Resend rejected the email", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("[email] Resend failed", e);
    return false;
  }
}

/** Sends one email to the site owner. */
export const sendOwnerEmail = (opts: EmailOptions) => sendEmail({ ...opts, to: ownerEmail() });
