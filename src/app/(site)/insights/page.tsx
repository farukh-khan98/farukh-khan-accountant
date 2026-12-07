import type { Metadata } from "next";
import JsonLd from "@/components/common/JsonLd";
import InsightsHero from "@/components/insights/InsightsHero";
import PostBrowser from "@/components/insights/PostBrowser";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getInsightsPage, getPosts, getSiteSettings } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getInsightsPage(), getSiteSettings()]);
  const { title, description } = page.seo;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : undefined; // falls back to src/app/opengraph-image.tsx

  // A page-level openGraph/twitter replaces the layout's, so the shared parts are repeated here.
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/insights" },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: "/insights", ...(image ? { images: image } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: image.map((i) => i.url) } : {}) },
  };
}

export default async function InsightsPage() {
  const [page, posts] = await Promise.all([getInsightsPage(), getPosts()]);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl("/insights")}#page`,
        url: absoluteUrl("/insights"),
        name: page.seo.title,
        description: page.seo.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: posts.slice(0, 20).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/insights/${p.slug}`), name: p.title })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Insights", item: absoluteUrl("/insights") },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <InsightsHero data={page.hero} />
      <section id="articles" className="container-x scroll-mt-24 pb-[var(--section-gap)]">
        <div className="mx-auto max-w-[1098px] pt-4 lg:pt-6">
          <PostBrowser posts={posts} copy={page.list} />
        </div>
      </section>
    </>
  );
}
