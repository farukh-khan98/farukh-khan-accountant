import type { Metadata } from "next";
import ThankYou from "@/components/contact/ThankYou";
import { getContactPage } from "@/sanity/lib/fetch";

/** Shown after the contact form is sent. Kept out of search results: it only makes sense right after submitting. */
export const metadata: Metadata = {
  title: { absolute: "Thank You | Farukh Khan" },
  robots: { index: false, follow: true },
};

export default async function ThankYouPage() {
  const page = await getContactPage();
  return <ThankYou data={page.thankYou} bgImage={page.contact.bgImage} />;
}
