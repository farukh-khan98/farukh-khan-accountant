"use server";

import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/** The action returns status codes only; all visible text comes from Sanity (see ContactForm). */
export interface ContactState {
  status: "idle" | "success" | "invalid" | "error";
  errors?: Partial<Record<"name" | "email" | "service" | "message", true>>;
}

/** Validates the form and stores it in Sanity (`contactSubmission`) when a write token is configured. */
export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const service = String(formData.get("service") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  const errors: NonNullable<ContactState["errors"]> = {};
  if (name.length < 2) errors.name = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = true;
  if (!service) errors.service = true;
  if (message.length < 5) errors.message = true;
  if (Object.keys(errors).length) return { status: "invalid", errors };

  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (projectId && token) {
    try {
      const client = createClient({ projectId, dataset, apiVersion, token, useCdn: false });
      await client.create({ _type: "contactSubmission", name, email, service, message, submittedAt: new Date().toISOString() });
    } catch {
      return { status: "error" };
    }
  } else {
    console.info("[contact] Sanity write token not configured; submission not stored.", { name, email, service });
  }
  return { status: "success" };
}
