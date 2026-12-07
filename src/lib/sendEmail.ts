import "server-only";

export const escapeHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Sends one email to the site owner through Resend's REST API (no extra package).
 * Without a verified domain Resend only allows the sender below, and only to the Resend account's own address.
 * Returns true when Resend accepted the email, false when it is not configured or failed.
 */
export async function sendOwnerEmail(opts: { subject: string; html: string; text: string; replyTo?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Farukh Khan Website <onboarding@resend.dev>",
        to: [process.env.CONTACT_TO_EMAIL || "rakesholla.innovaft@gmail.com"],
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      }),
    });
    if (!res.ok) console.error("[email] Resend rejected the email", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("[email] Resend failed", e);
    return false;
  }
}
