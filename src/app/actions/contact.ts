"use server";

import { createClient } from "next-sanity";
import { HONEYPOT, mayConfirm, tooManyFromVisitor } from "@/lib/contactProtection";
import { normalisePhone, validateContact, type ContactErrors } from "@/lib/contactValidation";
import { ownerEnquiryEmail, visitorConfirmationEmail } from "@/lib/contactEmails";
import { ownerEmail, sendEmail, sendOwnerEmail } from "@/lib/sendEmail";
import { apiVersion, dataset, projectId } from "@/sanity/env";
import { getContactPage } from "@/sanity/lib/fetch";

/** The action returns status codes only; all visible text comes from Sanity (see ContactForm). */
export interface ContactState {
  status: "idle" | "success" | "invalid" | "error";
  /** changes on every submit so the toast can restart */
  stamp?: number;
  errors?: ContactErrors;
}

/** Validates the form, stores it in Sanity (`contactSubmission`), emails the owner, then sends the visitor a confirmation. */
export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const get = (k: string) => String(formData.get(k) ?? "");
  // a filled hidden field means a bot: look successful, do nothing
  if (get(HONEYPOT)) return { status: "success", stamp: Date.now() };

  const phoneInput = get("phone").trim();
  const name = get("name").trim();
  const email = get("email").trim();
  const service = get("service").trim();
  const message = get("message").trim();

  const errors = validateContact({ name, email, phone: phoneInput, service, message });
  if (Object.keys(errors).length) return { status: "invalid", errors, stamp: Date.now() };
  const phone = normalisePhone(phoneInput);
  // only services from the dropdown (Sanity → Contact page), so the field cannot carry other text
  const { serviceOptions } = (await getContactPage()).contact;
  if (!serviceOptions.some((o) => o.trim() === service)) return { status: "invalid", errors: { service: true }, stamp: Date.now() };

  if (await tooManyFromVisitor()) {
    console.warn("[contact] Too many submissions from one visitor; blocked.");
    return { status: "error", stamp: Date.now() };
  }

  const submittedAt = new Date().toISOString();
  const token = process.env.SANITY_API_WRITE_TOKEN;
  let delivered = false;
  let confirm = false;

  // 1. store it in Sanity (when a write token is configured)
  if (projectId && token) {
    try {
      const client = createClient({ projectId, dataset, apiVersion, token, useCdn: false });
      // the dot in the ID keeps visitor data private: Sanity never shows such documents without a login
      await client.create({ _id: `contact.${crypto.randomUUID()}`, _type: "contactSubmission", name, email, ...(phone ? { phone } : {}), service, message, submittedAt });
      delivered = true;
      confirm = await mayConfirm(client, email);
    } catch (e) {
      console.error("[contact] Sanity save failed", e);
    }
  }

  // 2. email it to the owner through Resend
  const enquiry = { name, email, phone, service, message, submittedAt };
  const emailed = await sendOwnerEmail({ ...ownerEnquiryEmail(enquiry), replyTo: email });
  if (emailed) delivered = true;

  if (!delivered) {
    if ((projectId && token) || process.env.RESEND_API_KEY) return { status: "error", stamp: Date.now() };
    console.info("[contact] No Sanity token or Resend key configured; submission not stored.", { name, email, service });
  }

  // 3. confirm to the visitor, at most a few times a day per address (needs the Sanity save). The enquiry is already in, so a failure here is only logged.
  if (confirm && process.env.RESEND_API_KEY) {
    const confirmed = await sendEmail({ ...visitorConfirmationEmail(enquiry), to: email, replyTo: ownerEmail() });
    if (!confirmed) console.error("[contact] Confirmation email to the visitor was not sent (reason logged above). The enquiry itself was received.");
  }
  return { status: "success", stamp: Date.now() };
}
