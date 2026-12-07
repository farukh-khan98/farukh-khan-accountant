"use server";

import { createClient } from "next-sanity";
import { validateContact, type ContactErrors } from "@/lib/contactValidation";
import { escapeHtml, sendOwnerEmail } from "@/lib/sendEmail";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/** The action returns status codes only; all visible text comes from Sanity (see ContactForm). */
export interface ContactState {
  status: "idle" | "success" | "invalid" | "error";
  /** changes on every submit so the toast can restart */
  stamp?: number;
  errors?: ContactErrors;
}

/** Validates the form and stores it in Sanity (`contactSubmission`) when a write token is configured. */
export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const get = (k: string) => String(formData.get(k) ?? "");
  const phone = get("phone").trim();
  const name = get("name").trim();
  const email = get("email").trim();
  const service = get("service").trim();
  const message = get("message").trim();

  const errors = validateContact({ name, email, phone, service, message });
  if (Object.keys(errors).length) return { status: "invalid", errors, stamp: Date.now() };

  const submittedAt = new Date().toISOString();
  const token = process.env.SANITY_API_WRITE_TOKEN;
  let delivered = false;

  // 1. store it in Sanity (when a write token is configured)
  if (projectId && token) {
    try {
      const client = createClient({ projectId, dataset, apiVersion, token, useCdn: false });
      await client.create({ _type: "contactSubmission", name, email, ...(phone ? { phone } : {}), service, message, submittedAt });
      delivered = true;
    } catch (e) {
      console.error("[contact] Sanity save failed", e);
    }
  }

  // 2. email it to the owner through Resend
  const emailed = await sendOwnerEmail({
    subject: `New enquiry from ${name}: ${service}`,
    replyTo: email,
    html: `<h2>New website enquiry</h2><p><b>Name:</b> ${escapeHtml(name)}<br><b>Email:</b> ${escapeHtml(email)}<br><b>Phone:</b> ${escapeHtml(phone || "-")}<br><b>Service:</b> ${escapeHtml(service)}</p><p><b>Message:</b></p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
    text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || "-"}\nService: ${service}\n\n${message}`,
  });
  if (emailed) delivered = true;

  if (!delivered) {
    if ((projectId && token) || process.env.RESEND_API_KEY) return { status: "error", stamp: Date.now() };
    console.info("[contact] No Sanity token or Resend key configured; submission not stored.", { name, email, service });
  }
  return { status: "success", stamp: Date.now() };
}
