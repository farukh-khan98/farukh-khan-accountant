"use server";

import { createHash } from "node:crypto";
import { createClient } from "next-sanity";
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
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "invalid" };

  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (projectId && token) {
    try {
      const client = createClient({ projectId, dataset, apiVersion, token, useCdn: false });
      const id = `newsletter-${createHash("sha256").update(email).digest("hex").slice(0, 24)}`;
      await client.createIfNotExists({ _id: id, _type: "newsletterSubscriber", email, subscribedAt: new Date().toISOString() });
    } catch {
      return { status: "error" };
    }
  } else {
    console.info("[newsletter] Sanity write token not configured; subscription not stored.");
  }
  return { status: "success" };
}
