"use server";

import { createHash } from "node:crypto";
import { createClient } from "next-sanity";
import { isValidEmail } from "@/lib/contactValidation";
import { escapeHtml, sendOwnerEmail } from "@/lib/sendEmail";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/** Status codes only; the visible text comes from Sanity (see NewsletterBox). */
export interface NewsletterState {
  status: "idle" | "success" | "invalid" | "error";
}

/** Stores the address in Sanity (`newsletterSubscriber`). The same address twice is stored once. */
export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  // Hidden field that real visitors never fill in: bots do.
  if (String(formData.get("website") ?? "")) return { status: "success" };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (email.length > 120 || !isValidEmail(email)) return { status: "invalid" };

  const token = process.env.SANITY_API_WRITE_TOKEN;
  let saved = false;
  let isNew = true;
  if (projectId && token) {
    try {
      const client = createClient({ projectId, dataset, apiVersion, token, useCdn: false });
      // the dot in the ID keeps the address private: Sanity never shows such documents without a login
      const id = `newsletter.${createHash("sha256").update(email).digest("hex").slice(0, 24)}`;
      isNew = !(await client.getDocument(id));
      if (isNew) await client.create({ _id: id, _type: "newsletterSubscriber", email, subscribedAt: new Date().toISOString() });
      saved = true;
    } catch (e) {
      console.error("[newsletter] Sanity save failed", e);
    }
  }

  // tell the owner about each new subscriber (an address that is already on the list does not email again)
  let emailed = false;
  if (isNew) {
    emailed = await sendOwnerEmail({
      subject: "New newsletter subscriber",
      html: `<h2>New newsletter subscriber</h2><p>${escapeHtml(email)}</p>`,
      text: `New newsletter subscriber: ${email}`,
    });
  }

  if (!saved && !emailed) {
    if ((projectId && token) || process.env.RESEND_API_KEY) return { status: "error" };
    console.info("[newsletter] No Sanity token or Resend key configured; subscription not stored.");
  }
  return { status: "success" };
}
