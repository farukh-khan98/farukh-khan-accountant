import { escapeHtml, oneLine } from "@/lib/sendEmail";
import { WHATSAPP_URL, withWhatsAppMessage } from "@/lib/whatsapp";

/**
 * The two emails sent by the contact form: the enquiry for the owner and the confirmation for the visitor.
 * Email apps ignore most modern CSS, so this is tables and inline styles on purpose. Colours follow globals.css.
 */
export interface Enquiry {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  /** ISO date */
  submittedAt: string;
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const SITE = "https://farukhkhan.com";
const WHATSAPP_CHAT = withWhatsAppMessage(WHATSAPP_URL, "Hi Farukh, I sent a request through your website and would like to add something.");
/** The site logo as PNG: Gmail and Outlook do not show SVG, so Sanity's CDN converts it. */
const LOGO = "https://cdn.sanity.io/images/8cv9t1ef/production/e17b9f0db15c766be3a84a3e4f241efac46c9d08-169x42.svg?fm=png&amp;w=507";

const BRAND = "#1256ff";
const INK = "#010101";
const BODY = "#414141";
const MUTED = "#52565c";
const LINE = "#e3ebff";
const TINT = "#f3f7ff";
const FONT = "font-family:'Inter Tight',Inter,'Segoe UI',Helvetica,Arial,sans-serif;";

const formatDate = (iso: string) =>
  `${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso))} IST`;

const lines = (v: string) => escapeHtml(v).replace(/\r\n|\r|\n/g, "<br>");

/** Visitor text for the confirmation. Anyone can type any address in the form, so typed links must not become clickable. */
const withoutLinks = (v: string) => v.replace(/(?:https?:\/\/|www\.)\S+/gi, "[link]").replace(/\.(?=\S)/g, ".\u200b").replace(/@/g, "@\u200b");
const shorten = (v: string, max: number) => (v.length > max ? `${v.slice(0, max).trimEnd()}…` : v);

const heading = (lead: string, accent: string) =>
  `<h1 style="margin:0;${FONT}font-size:30px;line-height:38px;font-weight:700;letter-spacing:-0.5px;color:${INK};">${lead} <em style="font-style:italic;font-weight:400;color:${BRAND};">${accent}</em></h1>`;

const paragraph = (html: string, margin = "12px 0 0") => `<p style="margin:${margin};${FONT}font-size:16px;line-height:25px;color:${BODY};">${html}</p>`;

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn"><tr><td align="center" bgcolor="${BRAND}" style="border-radius:999px;background-color:${BRAND};box-shadow:0 10px 25px rgba(18,86,255,0.3);mso-padding-alt:14px 30px;"><a href="${href}" target="_blank" style="display:inline-block;padding:14px 30px;border-radius:999px;${FONT}font-size:16px;line-height:22px;font-weight:600;color:#ffffff;text-decoration:none;">${label}</a></td></tr></table>`;

/** Rounded pale-blue card with one label/value pair per row. Values are HTML that is already escaped. */
function detailsCard(rows: [label: string, value: string][]) {
  const body = rows
    .map(
      ([label, value], i) =>
        `<tr><td style="padding:14px 20px;${i ? `border-top:1px solid ${LINE};` : ""}${FONT}"><div style="font-size:13px;line-height:18px;color:${MUTED};">${label}</div><div style="margin-top:3px;font-size:16px;line-height:24px;font-weight:600;color:${INK};word-break:break-word;overflow-wrap:anywhere;">${value}</div></td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${TINT}" style="margin-top:24px;background-color:${TINT};border:1px solid ${LINE};border-radius:20px;border-collapse:separate;">${body}</table>`;
}

const link = (href: string, label: string) => `<a href="${href}" target="_blank" style="color:${BRAND};text-decoration:none;">${label}</a>`;

/** Page around both emails: logo, white rounded card with a blue top bar, footer. */
function layout({ title, preheader, content, footer }: { title: string; preheader: string; content: string; footer: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<title>${title}</title>
<style>
@media only screen and (max-width: 480px) {
  .outer { padding: 24px 12px !important; }
  .card { padding: 28px 20px !important; }
  .btn, .btn a { width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background-color:#eaf1ff;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eaf1ff" style="background-color:#eaf1ff;">
<tr><td align="center" class="outer" style="padding:40px 16px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td align="center" style="padding:0 0 24px;"><a href="${SITE}" target="_blank" style="text-decoration:none;"><img src="${LOGO}" width="169" height="42" alt="Farukh Khan" style="display:block;border:0;width:169px;height:42px;${FONT}font-size:22px;line-height:42px;font-weight:700;color:${INK};"></a></td></tr>
<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:28px;box-shadow:0 24px 50px -20px rgba(18,86,255,0.25);">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="center"><table role="presentation" width="120" cellpadding="0" cellspacing="0" border="0"><tr><td height="5" bgcolor="${BRAND}" style="height:5px;font-size:0;line-height:0;background-color:${BRAND};background-image:linear-gradient(90deg,#1256ff,#0088ff);border-radius:0 0 6px 6px;">&nbsp;</td></tr></table></td></tr>
<tr><td class="card" style="padding:35px 40px 40px;">
${content}
</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:24px 16px 0;${FONT}font-size:13px;line-height:21px;color:${MUTED};">${footer}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

/** To the owner: every submitted field, with a button that starts a reply to the visitor. */
export function ownerEnquiryEmail(e: Enquiry): EmailContent {
  const name = oneLine(e.name);
  const service = oneLine(e.service);
  const date = formatDate(e.submittedAt);
  const mail = encodeURIComponent(e.email).replace(/%40/g, "@");
  const reply = `mailto:${mail}?subject=${encodeURIComponent(`Re: Your enquiry about ${service}`)}&amp;body=${encodeURIComponent(`Hi ${name},\r\n\r\nThank you for getting in touch.\r\n\r\n`)}`;
  const phone = escapeHtml(e.phone);

  const content = `${heading("New Website", "Enquiry")}
${paragraph(`<strong style="color:${INK};">${escapeHtml(name)}</strong> sent a message through the contact form.`)}
${detailsCard([
    ["Full name", escapeHtml(name)],
    ["Email", link(`mailto:${mail}`, escapeHtml(e.email))],
    ["Phone number", e.phone ? link(`tel:${phone}`, phone) : "Not given"],
    ["Service needed", escapeHtml(service)],
    ["Message", `<span style="font-weight:400;color:${BODY};">${lines(e.message)}</span>`],
    ["Received", escapeHtml(date)],
  ])}
<div style="height:28px;line-height:28px;font-size:0;">&nbsp;</div>
${button(reply, "Reply by email")}
${paragraph("You can also press Reply in your email app. It goes straight to the visitor.", "18px 0 0").replace("font-size:16px;line-height:25px", "font-size:14px;line-height:21px")}`;

  return {
    subject: oneLine(`New enquiry from ${name}: ${service}`),
    html: layout({
      title: "New website enquiry",
      preheader: escapeHtml(`${service}: ${shorten(oneLine(e.message), 90)}`),
      content,
      footer: `Sent by the contact form on ${link(SITE, "farukhkhan.com")}`,
    }),
    text: `New website enquiry\n\nFull name: ${name}\nEmail: ${e.email}\nPhone number: ${e.phone || "Not given"}\nService needed: ${service}\nReceived: ${date}\n\nMessage:\n${e.message}\n\nReply to this email to answer ${name}.`,
  };
}

/** To the visitor: "we have received your request", with a short summary of what they sent. */
export function visitorConfirmationEmail(e: Enquiry): EmailContent {
  const name = withoutLinks(oneLine(e.name));
  const service = withoutLinks(shorten(oneLine(e.service), 80));
  const message = withoutLinks(shorten(e.message, 200));

  const rows: [string, string][] = [
    ["Service needed", escapeHtml(service)],
    ["Your message", `<span style="font-weight:400;color:${BODY};">${lines(message)}</span>`],
  ];
  if (e.phone) rows.splice(1, 0, ["Phone number", escapeHtml(e.phone)]);

  const content = `${heading("We’ve Received", "Your Request")}
${paragraph(`Hi ${escapeHtml(name)},`, "16px 0 0")}
${paragraph("Thank you for getting in touch. Your request has been sent, and Farukh will get back to you within one working day.", "8px 0 0")}
${detailsCard(rows)}
${paragraph("Need to add something? Reply to this email, or send a message on WhatsApp.", "24px 0 20px")}
${button(WHATSAPP_CHAT, "Chat on WhatsApp")}`;

  return {
    subject: "We’ve received your request | Farukh Khan",
    html: layout({
      title: "We’ve received your request",
      preheader: "Your request has been sent. Farukh will get back to you within one working day.",
      content,
      footer: `Farukh Khan, Accountant in Hisar, Haryana<br>${link(SITE, "farukhkhan.com")}<br><br>You got this email because this address was entered in the contact form. If that wasn’t you, you can ignore it.`,
    }),
    text: `Hi ${name},\n\nThank you for getting in touch. Your request has been sent, and Farukh will get back to you within one working day.\n\nService needed: ${service}\n${e.phone ? `Phone number: ${e.phone}\n` : ""}Your message:\n${message}\n\nNeed to add something? Reply to this email, or send a message on WhatsApp: ${WHATSAPP_URL}\n\nFarukh Khan, Accountant in Hisar, Haryana\n${SITE}\n\nYou got this email because this address was entered in the contact form. If that wasn’t you, you can ignore it.`,
  };
}
