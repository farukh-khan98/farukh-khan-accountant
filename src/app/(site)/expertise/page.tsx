import type { Metadata } from "next";
import ExpertiseHero from "@/components/expertise/hero/ExpertiseHero";
import NotepadFaq from "@/components/expertise/faq/NotepadFaq";
import ProcessSection from "@/components/expertise/process/ProcessSection";
import ServicesTabs from "@/components/expertise/services/ServicesTabs";
import JsonLd from "@/components/common/JsonLd";
import BlogSection from "@/components/homepage/blog/BlogSection";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getExpertisePage, getHomePage, getSiteSettings } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getExpertisePage(), getSiteSettings()]);
  const { title, description } = page.seo;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : undefined; // falls back to src/app/opengraph-image.tsx

  // A page-level openGraph/twitter replaces the layout's, so the shared parts are repeated here.
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/expertise" },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: "/expertise", ...(image ? { images: image } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: image.map((i) => i.url) } : {}) },
  };
}

export default async function ExpertisePage() {
  const [data, home] = await Promise.all([getExpertisePage(), getHomePage()]);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${absoluteUrl("/expertise")}#page`,
        url: absoluteUrl("/expertise"),
        name: data.seo.title,
        description: data.seo.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#business` },
      },
      {
        "@type": "OfferCatalog",
        name: "Accounting and tax services",
        itemListElement: data.services.items.map((s) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: s.title, description: s.text, provider: { "@id": `${siteUrl}/#business` } },
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${absoluteUrl("/expertise")}#faq`,
        mainEntity: data.faq.items.map((q) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: { "@type": "Answer", text: q.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Expertise", item: absoluteUrl("/expertise") },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <ExpertiseHero data={data.hero} />
      <ServicesTabs data={data.services} />
      <ProcessSection data={data.process} />
      <NotepadFaq data={data.faq} />
      {/* the blue call-to-action band follows directly, so this page needs its own gap (Figma: 125px) */}
      <div className="pb-[var(--section-gap)]">
        <BlogSection data={home.blog} />
      </div>
    </>
  );
}
