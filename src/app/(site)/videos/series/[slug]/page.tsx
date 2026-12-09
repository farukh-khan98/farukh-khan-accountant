import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/common/JsonLd";
import { reveal } from "@/components/common/helper";
import InsightsHero from "@/components/insights/InsightsHero";
import VideoCard from "@/components/videos/VideoCard";
import { videosData } from "@/data/videos";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { inSeriesOrder, levelLabel } from "@/lib/videos";
import { getSiteSettings, getVideoSeries, getVideos } from "@/sanity/lib/fetch";

/** At least one path is needed to build the route; with no series yet it is a placeholder that shows "not found". */
export async function generateStaticParams() {
  const series = await getVideoSeries();
  return series.length ? series.map((s) => ({ slug: s.slug })) : [{ slug: "coming-soon" }];
}

export async function generateMetadata({ params }: PageProps<"/videos/series/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [all, site] = await Promise.all([getVideoSeries(), getSiteSettings()]);
  const series = all.find((s) => s.slug === slug);
  if (!series) return { title: "Series not found", robots: { index: false } };

  const title = `${series.title}: ${levelLabel(series.level)} Hindi Video Series | Farukh Khan`;
  const description = series.description || `${series.title}: a series of short Hindi videos by Farukh Khan, an accountant in Hisar, Haryana.`;
  const path = `/videos/series/${series.slug}`;
  const image = site.seo.ogImage?.src ? [{ url: site.seo.ogImage.src }] : undefined;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: path, ...(image ? { images: image } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: image.map((i) => i.url) } : {}) },
  };
}

export default function SeriesPage({ params }: PageProps<"/videos/series/[slug]">) {
  // `params` is read inside <Suspense> so a series added later can open without a redeploy.
  return (
    <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
      <Series params={params} />
    </Suspense>
  );
}

async function Series({ params }: { params: PageProps<"/videos/series/[slug]">["params"] }) {
  const { slug } = await params;
  const [allSeries, videos] = await Promise.all([getVideoSeries(), getVideos()]);
  const series = allSeries.find((s) => s.slug === slug);
  if (!series) notFound();

  const { hero, list } = videosData;
  const episodes = inSeriesOrder(videos.filter((v) => v.series?.slug === series.slug));
  const url = absoluteUrl(`/videos/series/${series.slug}`);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name: series.title,
        description: series.description || undefined,
        inLanguage: "hi-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@type": "ItemList", itemListElement: episodes.map((v, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/videos/${v.slug}`), name: v.title })) },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Videos", item: absoluteUrl("/videos") },
          { "@type": "ListItem", position: 3, name: series.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <InsightsHero
        data={{
          texture: hero.texture,
          heading: { lead: series.title, accent: `${levelLabel(series.level)} series` },
          description: series.description || hero.description,
          cta: { label: "Watch Episodes", href: "#episodes" },
        }}
      />
      <section id="episodes" className="container-x scroll-mt-24 pb-[var(--section-gap)]">
        <div className="mx-auto max-w-[1098px] pt-4 lg:pt-6">
          {episodes.length ? (
            <ol className="grid grid-cols-1 justify-center gap-6 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,350px))]">
              {episodes.map((v, i) => (
                <li key={v.slug} {...reveal("card", (i % 3) * 120)}>
                  <VideoCard video={v} watchLabel={list.watchLabel} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-lead mx-auto max-w-[480px] text-center">{list.emptyText}</p>
          )}
        </div>
      </section>
    </>
  );
}
