import type { Metadata } from "next";
import AboutSection from "@/components/homepage/about/AboutSection";
import BlogSection from "@/components/homepage/blog/BlogSection";
import ExperienceSection from "@/components/homepage/experience/ExperienceSection";
import HomepageHero from "@/components/homepage/hero/HomepageHero";
import LogoStrip from "@/components/homepage/logos/LogoStrip";
import ServicesSection from "@/components/homepage/services/ServicesSection";
import ToolsSection from "@/components/homepage/tools/ToolsSection";
import JsonLd from "@/components/common/JsonLd";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getContactPage, getHomePage, getSiteSettings } from "@/sanity/lib/fetch";

// Page-level URLs live here (not in the root layout): the Studio route is a catch-all, and a relative
// canonical would need request data there, which Next.js cannot prerender.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [data, site, contact] = await Promise.all([getHomePage(), getSiteSettings(), getContactPage()]);
  const { seo } = site;
  const email = contact.contact.details.find((d) => d.type === "email")?.value;
  const portrait = absoluteUrl(data.hero.portrait.src);

  // schema.org structured data: who/what/where, so Google can show rich, local results.
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: absoluteUrl("/"),
        name: "Farukh Khan",
        description: site.siteDescription,
        inLanguage: "en-IN",
        publisher: { "@id": `${siteUrl}/#business` },
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}/#person`,
        name: "Farukh Khan",
        jobTitle: "Accountant & Finance Lead",
        url: absoluteUrl("/"),
        image: portrait,
        ...(email ? { email } : {}),
        ...(seo.sameAs.length ? { sameAs: seo.sameAs } : {}),
        knowsAbout: seo.keywords,
        address: { "@type": "PostalAddress", addressLocality: seo.locality, addressRegion: seo.region, addressCountry: seo.country },
      },
      {
        "@type": seo.businessType || "AccountingService",
        "@id": `${siteUrl}/#business`,
        name: "Farukh Khan — Accounting & Tax Services",
        description: site.siteDescription,
        url: absoluteUrl("/"),
        image: portrait,
        ...(email ? { email } : {}),
        ...(seo.phone ? { telephone: seo.phone } : {}),
        ...(seo.priceRange ? { priceRange: seo.priceRange } : {}),
        ...(seo.openingHours?.length ? { openingHours: seo.openingHours } : {}),
        ...(seo.mapUrl ? { hasMap: seo.mapUrl } : {}),
        founder: { "@id": `${siteUrl}/#person` },
        address: {
          "@type": "PostalAddress",
          ...(seo.streetAddress ? { streetAddress: seo.streetAddress } : {}),
          addressLocality: seo.locality,
          addressRegion: seo.region,
          ...(seo.postalCode ? { postalCode: seo.postalCode } : {}),
          addressCountry: seo.country,
        },
        areaServed: seo.areaServed.map((name) => ({ "@type": "Place", name })),
        ...(seo.sameAs.length ? { sameAs: seo.sameAs } : {}),
        knowsAbout: seo.keywords,
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: data.services.heading.lead.replace(/\n/g, " "),
          itemListElement: data.services.items.map((item) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: item.title, description: item.text, provider: { "@id": `${siteUrl}/#business` } },
          })),
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <HomepageHero data={data.hero} />
      <div className="pt-[46px]">
        <LogoStrip data={data.logoStrip} />
      </div>
      <AboutSection data={data.about} />
      <ServicesSection data={data.services} />
      <ExperienceSection data={data.experience} />
      <ToolsSection data={data.tools} />
      {/* the blue call-to-action band now follows directly, so the page keeps its own gap */}
      <div className="pb-[var(--section-gap)]">
        <BlogSection data={data.blog} />
      </div>
    </>
  );
}
