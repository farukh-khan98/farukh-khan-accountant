import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy | Farukh Khan" },
  description: "How this website collects and uses your information: contact form details, newsletter email, analytics and cookies.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: { type: "website", siteName: "Farukh Khan", title: "Privacy Policy | Farukh Khan", url: "/privacy-policy", locale: "en_IN" },
};

const UPDATED = "16 December 2026";
const EMAIL = "farukh.innovaft@gmail.com";

const h2 = "font-heading mt-10 text-[24px] leading-[32px] font-bold tracking-[-0.02em] text-ink-black lg:text-[28px]";
const p = "mt-3 text-[16px] leading-[27px] text-[#565b6b] lg:text-[17px]";

/** Plain-language privacy notice. Review the wording with your adviser; update it when the site collects anything new. */
export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-[820px] px-6 pt-36 pb-20 lg:pt-44">
      <h1 className="font-heading text-[36px] leading-[44px] font-bold tracking-[-0.02em] text-ink-black lg:text-[52px] lg:leading-[60px]">Privacy Policy</h1>
      <p className={p}>Last updated: {UPDATED}. This policy explains what {absoluteUrl("/").replace(/\/$/, "")} (the &ldquo;site&rdquo;, run by Farukh Khan in Hisar, Haryana, India) does with your information.</p>

      <h2 className={h2}>What we collect</h2>
      <ul className="mt-3 ml-6 list-disc space-y-2 text-[16px] leading-[27px] text-[#565b6b] lg:text-[17px]">
        <li><strong>Contact form:</strong> your name, email address, phone number (if you give it), the service you ask about and your message.</li>
        <li><strong>Newsletter:</strong> your email address.</li>
        <li><strong>Analytics:</strong> anonymous usage data such as pages viewed, device type and approximate location, collected through Google Tag Manager and Google Analytics, which use cookies.</li>
      </ul>
      <p className={p}>The free tools on this site run in your browser. The figures you type into a calculator, and any file you open in a tool, are not sent to us.</p>

      <h2 className={h2}>Why we use it</h2>
      <p className={p}>To reply to your message, to send the newsletter you asked for, and to understand how the site is used so we can improve it. We do not sell your information.</p>

      <h2 className={h2}>Who handles it</h2>
      <p className={p}>We use service providers to run the site: Cloudflare (hosting), Sanity (storing form submissions and content), Resend (sending email) and Google (analytics). They process data only to provide those services.</p>

      <h2 className={h2}>How long we keep it</h2>
      <p className={p}>Contact messages are kept for as long as needed to answer you and keep a record of the conversation. Newsletter emails are kept until you unsubscribe. Ask us to delete your data at any time.</p>

      <h2 className={h2}>Cookies</h2>
      <p className={p}>Analytics cookies help us count visits. You can block or delete cookies in your browser settings, or use Google&rsquo;s opt-out add-on, without losing access to the site.</p>

      <h2 className={h2}>Your choices</h2>
      <p className={p}>You can ask to see, correct or delete the information we hold about you, or withdraw your consent, by writing to <a className="text-brand underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>. We will reply within a reasonable time.</p>

      <h2 className={h2}>Changes</h2>
      <p className={p}>If this policy changes, the new version will appear on this page with a new date.</p>
    </main>
  );
}
