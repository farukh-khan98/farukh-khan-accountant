/** Contact form rules, shared by the browser (instant feedback) and the server action (the real check). */
export type ContactField = "name" | "email" | "phone" | "service" | "message";
export type ContactErrors = Partial<Record<ContactField, true>>;

export const LIMITS = { nameMax: 60, emailMax: 120, phoneMin: 10, phoneMax: 15, phoneTextMax: 22, messageMin: 10, messageMax: 2000 } as const;

/** Phone field while typing: digits, spaces, hyphens, brackets and a leading +, so "+91 98765 43210" can be entered as shown. */
export const phoneText = (v: string) => v.replace(/[^\d\s()+-]/g, "").replace(/(?!^)\+/g, "").slice(0, LIMITS.phoneTextMax);

/** Phone as stored and used in tel: links: digits with an optional leading +. */
export const normalisePhone = (v: string) => (v.trim().startsWith("+") ? "+" : "") + v.replace(/\D/g, "");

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
  const phone = v.phone.trim();
  const digits = phone.replace(/\D/g, "").length;
  if (phone && !(/^\+?[\d\s()-]+$/.test(phone) && digits >= LIMITS.phoneMin && digits <= LIMITS.phoneMax)) errors.phone = true;
  if (!v.service.trim()) errors.service = true;
  const message = v.message.trim();
  if (message.length < LIMITS.messageMin || message.length > LIMITS.messageMax) errors.message = true;
  return errors;
}
