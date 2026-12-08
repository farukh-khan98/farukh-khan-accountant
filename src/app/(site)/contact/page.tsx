import type { Metadata } from "next";
import ContactSection from "@/components/contact/ContactSection";
import HelpSection from "@/components/contact/HelpSection";
import ScrollToForm from "@/components/contact/ScrollToForm";
import JsonLd from "@/components/common/JsonLd";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getContactPage, getSiteSettings } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getContactPage(), getSiteSettings()]);
  const { title, description } = page.seo;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : undefined; // falls back to src/app/opengraph-image.tsx

  // A page-level openGraph/twitter replaces the layout's, so the shared parts are repeated here.
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/contact" },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: "/contact", ...(image ? { images: image } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: image.map((i) => i.url) } : {}) },
  };
}

export default async function ContactPage() {
  const page = await getContactPage();
  const email = page.contact.details.find((d) => d.type === "email")?.value;
  const location = page.contact.details.find((d) => d.type === "location")?.value;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${absoluteUrl("/contact")}#page`,
        url: absoluteUrl("/contact"),
        name: page.seo.title,
        description: page.seo.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#business` },
        ...(email || location
          ? {
              mainEntity: {
                "@type": "Organization",
                "@id": `${siteUrl}/#business`,
                name: "Farukh Khan",
                ...(email ? { email } : {}),
                ...(location ? { address: { "@type": "PostalAddress", addressLocality: location } } : {}),
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Contact", item: absoluteUrl("/contact") },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <ScrollToForm />
      <ContactSection data={page.contact} />
      <HelpSection data={page.contact.help} />
    </>
  );
}
