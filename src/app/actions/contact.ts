"use server";

import { createClient } from "next-sanity";
import { validateContact, type ContactErrors } from "@/lib/contactValidation";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/** The action returns status codes only; all visible text comes from Sanity (see ContactForm). */
export interface ContactState {
  status: "idle" | "success" | "invalid" | "error";
  /** changes on every submit so the toast can restart */
  stamp?: number;
  errors?: ContactErrors;
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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
  const resendKey = process.env.RESEND_API_KEY;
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

  // 2. email it through Resend (plain REST call, no extra package)
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          // without a verified domain Resend only allows this sender, and only to the Resend account's own address
          from: process.env.CONTACT_FROM_EMAIL || "Farukh Khan Website <onboarding@resend.dev>",
          to: [process.env.CONTACT_TO_EMAIL || "rakesholla.innovaft@gmail.com"],
          reply_to: email,
          subject: `New enquiry from ${name}: ${service}`,
          html: `<h2>New website enquiry</h2><p><b>Name:</b> ${esc(name)}<br><b>Email:</b> ${esc(email)}<br><b>Phone:</b> ${esc(phone || "-")}<br><b>Service:</b> ${esc(service)}</p><p><b>Message:</b></p><p>${esc(message).replace(/\n/g, "<br>")}</p>`,
          text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || "-"}\nService: ${service}\n\n${message}`,
        }),
      });
      if (res.ok) delivered = true;
      else console.error("[contact] Resend rejected the email", res.status, await res.text());
    } catch (e) {
      console.error("[contact] Resend failed", e);
    }
  }

  if (!delivered) {
    if (projectId && token || resendKey) return { status: "error", stamp: Date.now() };
    console.info("[contact] No Sanity token or Resend key configured; submission not stored.", { name, email, service });
  }
  return { status: "success", stamp: Date.now() };
}
