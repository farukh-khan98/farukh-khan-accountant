/** Contact form rules, shared by the browser (instant feedback) and the server action (the real check). */
export type ContactField = "name" | "email" | "phone" | "service" | "message";
export type ContactErrors = Partial<Record<ContactField, true>>;

export const LIMITS = { nameMax: 60, emailMax: 120, phoneMin: 10, phoneMax: 15, messageMin: 10, messageMax: 2000 } as const;

/** Phone field: digits only. */
export const digitsOnly = (v: string) => v.replace(/\D/g, "").slice(0, LIMITS.phoneMax);

const NAME = /^[\p{L}][\p{L}\p{M}\s.'’-]*$/u;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/** Same email rule as the contact form (also used by the newsletter box). */
export const isValidEmail = (email: string) => email.length <= LIMITS.emailMax && EMAIL.test(email) && !email.includes("..");

export function validateContact(v: Record<ContactField, string>): ContactErrors {
  const errors: ContactErrors = {};
  const name = v.name.trim();
  if (name.length < 2 || name.length > LIMITS.nameMax || !NAME.test(name)) errors.name = true;
  const email = v.email.trim();
  if (!isValidEmail(email)) errors.email = true;
  // optional, but when given it must be 10 to 15 digits
  if (v.phone && !(/^\d+$/.test(v.phone) && v.phone.length >= LIMITS.phoneMin && v.phone.length <= LIMITS.phoneMax)) errors.phone = true;
  if (!v.service.trim()) errors.service = true;
  const message = v.message.trim();
  if (message.length < LIMITS.messageMin || message.length > LIMITS.messageMax) errors.message = true;
  return errors;
}
