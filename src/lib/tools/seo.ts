import type { Metadata } from "next";
import { absoluteUrl, defaultOgImage } from "@/lib/seo";
import type { ToolDoc } from "@/types/tools";

export function buildToolMetadata(tool: ToolDoc, ogImage?: { src: string; width: number; height: number; alt?: string } | null): Metadata {
  const path = `/tools/${tool.slug}`;
  const { title, description } = tool.seo;
  const image = ogImage?.src
    ? [{ url: ogImage.src, width: ogImage.width, height: ogImage.height, alt: ogImage.alt || title }]
    : defaultOgImage;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Farukh Khan",
      title,
      description,
      locale: "en_IN",
      url: path,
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

export function buildToolJsonLd(tool: ToolDoc, parentCrumb?: { name: string; path: string }) {
  const path = `/tools/${tool.slug}`;
  const crumbs = [
    { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
    { "@type": "ListItem", position: 2, name: "Free Tools", item: absoluteUrl("/tools") },
  ];
  if (parentCrumb) {
    crumbs.push({ "@type": "ListItem", position: 3, name: parentCrumb.name, item: absoluteUrl(parentCrumb.path) });
    crumbs.push({ "@type": "ListItem", position: 4, name: tool.title, item: absoluteUrl(path) });
  } else {
    crumbs.push({ "@type": "ListItem", position: 3, name: tool.title, item: absoluteUrl(path) });
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${absoluteUrl(path)}#app`,
        name: tool.title,
        description: tool.seo.description,
        url: absoluteUrl(path),
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        inLanguage: "en-IN",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${absoluteUrl(path)}#faq`,
        mainEntity: tool.faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs,
      },
    ],
  };
}
