import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/common/JsonLd";
import NotepadFaq from "@/components/expertise/faq/NotepadFaq";
import ProcessSection from "@/components/expertise/process/ProcessSection";
import BlogSection from "@/components/homepage/blog/BlogSection";
import ServiceHero from "@/components/services/ServiceHero";
import { OtherServices, ServiceDocuments, ServiceIncluded, ServiceOverview } from "@/components/services/ServiceSections";
import { defaultTools } from "@/data/tools";
import { getServiceBySlug, servicePages } from "@/data/services";
import { absoluteUrl, defaultOgImage, siteUrl } from "@/lib/seo";
import { getExpertisePage, getHomePage, getSiteSettings } from "@/sanity/lib/fetch";

export const dynamicParams = false;

export function generateStaticParams() {
  return servicePages.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getServiceBySlug(slug);
  if (!s) return {};
  const site = await getSiteSettings();
  const { title, description, keywords } = s.seo;
  const path = `/services/${s.slug}`;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : defaultOgImage;
  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: path, images: image },
    twitter: { card: "summary_large_image", title, description, images: image.map((i) => i.url) },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getServiceBySlug(slug);
  if (!s) notFound();

  const [expertise, home] = await Promise.all([getExpertisePage(), getHomePage()]);
  const path = `/services/${s.slug}`;
  const tools = s.toolSlugs.map((t) => defaultTools.find((d) => d.slug === t)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${absoluteUrl(path)}#page`,
        url: absoluteUrl(path),
        name: s.seo.title,
        description: s.seo.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${absoluteUrl(path)}#service` },
        breadcrumb: { "@id": `${absoluteUrl(path)}#breadcrumb` },
      },
      {
        "@type": "Service",
        "@id": `${absoluteUrl(path)}#service`,
        name: `${s.name} services in Hisar`,
        serviceType: s.name,
        description: s.seo.description,
        url: absoluteUrl(path),
        provider: { "@id": `${siteUrl}/#business` },
        areaServed: [{ "@type": "City", name: "Hisar" }, { "@type": "State", name: "Haryana" }, { "@type": "Country", name: "India" }],
        keywords: s.seo.keywords.join(", "),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: `${s.name} service includes`,
          itemListElement: s.included.items.map((i) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: i.title, description: i.text } })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${absoluteUrl(path)}#faq`,
        mainEntity: s.faq.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${absoluteUrl(path)}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Services", item: absoluteUrl("/services") },
          { "@type": "ListItem", position: 3, name: s.name, item: absoluteUrl(path) },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <ServiceHero s={s} />
      <ServiceOverview s={s} />
      <ServiceIncluded s={s} />
      <ProcessSection data={expertise.process} />
      <ServiceDocuments s={s} tools={tools} />
      <NotepadFaq
        data={{
          heading: { lead: `${s.name} Questions,`, accent: "Answered." },
          description: `Common questions about ${s.name.toLowerCase()} services in Hisar.`,
          items: s.faq.map((q) => ({ question: q.question, answer: q.answer })),
          footerLink: { label: "Ask your own question", href: `/contact?service=${encodeURIComponent(s.contactService)}` },
        }}
      />
      <OtherServices current={s.slug} all={servicePages} />
      <div className="pb-[var(--section-gap)]">
        <BlogSection data={home.blog} />
      </div>
    </>
  );
}
