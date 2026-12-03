import type { Metadata } from "next";
import JsonLd from "@/components/common/JsonLd";
import ToolsHub from "@/components/tools/hub/ToolsHub";
import ToolCta from "@/components/tools/shell/ToolCta";
import ToolDisclaimer from "@/components/tools/shell/ToolDisclaimer";
import ToolFaq from "@/components/tools/shell/ToolFaq";
import ToolHero from "@/components/tools/shell/ToolHero";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getSiteSettings, getToolsHub, getToolsList } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [hub, site] = await Promise.all([getToolsHub(), getSiteSettings()]);
  const { title, description } = hub.seo;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : undefined;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/tools" },
    openGraph: {
      type: "website",
      siteName: "Farukh Khan",
      title,
      description,
      locale: "en_IN",
      url: "/tools",
      ...(image ? { images: image } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: image.map((i) => i.url) } : {}),
    },
  };
}

export default async function ToolsHubPage() {
  const [hub, tools] = await Promise.all([getToolsHub(), getToolsList()]);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl("/tools")}#page`,
        url: absoluteUrl("/tools"),
        name: hub.seo.title,
        description: hub.seo.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
      },
      {
        "@type": "FAQPage",
        "@id": `${absoluteUrl("/tools")}#faq`,
        mainEntity: hub.faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Free Tools", item: absoluteUrl("/tools") },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <ToolHero
        heading={hub.heading}
        lead={hub.intro}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Free Tools" }]}
        chips={hub.trustChips}
      />

      <section className="relative bg-canvas pb-16">
        <div className="container-x">
          <ToolsHub groups={hub.groups} tools={tools} />
        </div>
      </section>

      <ToolFaq items={hub.faqs} />
      <ToolDisclaimer text={hub.disclaimer} />
      <ToolCta
        text="Need monthly accounting, GST filing, TDS returns, or ITR consultation for your business?"
        label="Contact Farukh"
      />
    </>
  );
}
