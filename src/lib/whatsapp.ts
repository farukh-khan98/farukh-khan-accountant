export const WHATSAPP_URL = "https://wa.me/917876408306";

const DEFAULT_MESSAGE = "Hi Farukh, I visited your website and would like to know more about your accounting and tax services.";

/**
 * Adds a ready-typed message to a WhatsApp chat link, so the visitor only has to press send.
 * Other links, and WhatsApp links that already carry their own text (set in the CMS), are returned unchanged.
 */
export function withWhatsAppMessage(href: string, message = DEFAULT_MESSAGE): string {
  if (!/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href) || /[?&]text=/i.test(href)) return href;
  return `${href}${href.includes("?") ? "&" : "?"}text=${encodeURIComponent(message)}`;
}
