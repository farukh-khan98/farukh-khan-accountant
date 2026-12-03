import type { Metadata } from "next";
import { aboutFontClasses } from "@/components/about/fonts";
import AboutHero from "@/components/about/hero/AboutHero";
import ExpertiseSection from "@/components/about/expertise/ExpertiseSection";
import FaqSection from "@/components/about/faq/FaqSection";
import LearningSection from "@/components/about/learning/LearningSection";
import ProcessSection from "@/components/about/process/ProcessSection";
import StorySection from "@/components/about/story/StorySection";
import SkillsTicker from "@/components/about/ticker/SkillsTicker";
import TrustSection from "@/components/about/trust/TrustSection";
import JsonLd from "@/components/common/JsonLd";
import ContactSection from "@/components/homepage/contact/ContactSection";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getAboutPage, getHomePage, getSiteSettings } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [about, site] = await Promise.all([getAboutPage(), getSiteSettings()]);
  const { title, description } = about.seo;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : undefined; // falls back to src/app/opengraph-image.tsx

  // A page-level openGraph/twitter replaces the layout's, so the shared parts are repeated here.
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/about" },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: "/about", ...(image ? { images: image } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: image.map((i) => i.url) } : {}) },
  };
}

export default async function AboutPage() {
  const [data, home, site] = await Promise.all([getAboutPage(), getHomePage(), getSiteSettings()]);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${absoluteUrl("/about")}#page`,
        url: absoluteUrl("/about"),
        name: data.seo.title,
        description: data.seo.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#person` },
        primaryImageOfPage: absoluteUrl(data.hero.portrait.src),
      },
      {
        "@type": "FAQPage",
        "@id": `${absoluteUrl("/about")}#faq`,
        mainEntity: data.faq.items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: site.nav.find((n) => n.href === "/about")?.label ?? "About", item: absoluteUrl("/about") },
        ],
      },
    ],
  };

  return (
    <div className={aboutFontClasses}>
      <JsonLd data={structuredData} />
      <AboutHero data={data.hero} />
      <SkillsTicker data={data.ticker} />
      <StorySection data={data.story} />
      <LearningSection data={data.learning} />
      <ExpertiseSection data={data.expertise} />
      <ProcessSection data={data.process} />
      <TrustSection data={data.trust} />
      <FaqSection data={data.faq} />
      <ContactSection data={home.contact} />
    </div>
  );
}
