import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/common/JsonLd";
import { reveal } from "@/components/common/helper";
import InsightsHero from "@/components/insights/InsightsHero";
import VideoBrowser from "@/components/videos/VideoBrowser";
import { videosData } from "@/data/videos";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { getSiteSettings, getVideoSeries, getVideos } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings();
  const { title, description } = videosData.seo;
  const image = site.seo.ogImage?.src
    ? [{ url: site.seo.ogImage.src, width: site.seo.ogImage.width, height: site.seo.ogImage.height, alt: site.seo.ogImage.alt || title }]
    : undefined; // falls back to src/app/opengraph-image.tsx

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/videos" },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: "/videos", ...(image ? { images: image } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: image.map((i) => i.url) } : {}) },
  };
}

export default async function VideosPage() {
  const [videos, series] = await Promise.all([getVideos(), getVideoSeries()]);
  const { hero, list, seo } = videosData;
  const shownSeries = series.filter((s) => s.count > 0);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl("/videos")}#page`,
        url: absoluteUrl("/videos"),
        name: seo.title,
        description: seo.description,
        inLanguage: "hi-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        ...(videos.length
          ? { mainEntity: { "@type": "ItemList", itemListElement: videos.slice(0, 20).map((v, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/videos/${v.slug}`), name: v.title })) } }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Videos", item: absoluteUrl("/videos") },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <InsightsHero data={hero} />
      <section id="videos" className="container-x scroll-mt-24 pb-[var(--section-gap)]">
        <div className="mx-auto max-w-[1098px] pt-4 lg:pt-6">
          {shownSeries.length ? (
            <nav aria-label={list.seriesHeading.lead + " " + list.seriesHeading.accent} {...reveal("up")} className="mb-8 flex flex-wrap items-center gap-2.5 lg:mb-10">
              <span className="mr-1 text-[16px] leading-6 font-semibold text-ink-black">{list.seriesHeading.accent}</span>
              {shownSeries.map((s) => (
                <Link
                  key={s.slug}
                  href={`/videos/series/${s.slug}`}
                  prefetch={false}
                  className="inline-flex h-10 items-center rounded-full border border-brand/30 bg-[#eef3ff] px-5 text-[16px] leading-6 text-brand transition-colors hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {s.title} ({s.count})
                </Link>
              ))}
            </nav>
          ) : null}
          <VideoBrowser videos={videos} copy={list} />
        </div>
      </section>
    </>
  );
}
