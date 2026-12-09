import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/common/JsonLd";
import { reveal } from "@/components/common/helper";
import ChannelHeader from "@/components/videos/ChannelHeader";
import PlaylistCard from "@/components/videos/PlaylistCard";
import { ShortsIcon } from "@/components/videos/PlayIcon";
import ShortCard from "@/components/videos/ShortCard";
import VideoBrowser from "@/components/videos/VideoBrowser";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { inSeriesOrder, onlyShorts, onlyVideos } from "@/lib/videos";
import { getSiteSettings, getVideoSeries, getVideos, getVideosPage } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getSiteSettings(), getVideosPage()]);
  const { title, description } = page.seo;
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
  const [all, series, page] = await Promise.all([getVideos(), getVideoSeries(), getVideosPage()]);
  const videos = onlyVideos(all);
  const shortList = onlyShorts(all);
  const { list, seo, shorts, tabs, channel } = page;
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
        ...(all.length
          ? { mainEntity: { "@type": "ItemList", itemListElement: all.slice(0, 20).map((v, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/videos/${v.slug}`), name: v.title })) } }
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
      <ChannelHeader data={page} count={all.length} hasSeries={shownSeries.length > 0} />

      <div id="videos" className="container-x scroll-mt-24 pb-[var(--section-gap)]">
        <div className="mx-auto max-w-[1280px]">
          {all.length ? (
            <section aria-labelledby="shorts-heading" {...reveal("up")} className="mt-6 lg:mt-8">
              <div className="flex items-center justify-between">
                <h2 id="shorts-heading" className="font-heading flex items-center gap-2 text-[20px] leading-7 font-bold text-ink-black">
                  <ShortsIcon className="size-7" />
                  {shorts.heading}
                </h2>
                {shortList.length ? (
                  <Link href="/videos/shorts" prefetch={false} className="rounded-full px-3 py-1.5 text-[14px] font-medium text-brand transition-colors hover:bg-[#eef3ff] focus-visible:outline-2 focus-visible:outline-brand">
                    {shorts.viewAll}
                  </Link>
                ) : null}
              </div>
              {shortList.length ? (
                <ul className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] max-sm:-mx-5 max-sm:scroll-px-5 max-sm:px-5 sm:gap-4 [&::-webkit-scrollbar]:hidden">
                  {shortList.slice(0, 12).map((v) => (
                    <li key={v.slug} className="w-[42vw] max-w-[220px] shrink-0 snap-start sm:w-[200px]">
                      <ShortCard video={v} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 flex items-center gap-3 rounded-xl bg-[#f2f2f2] px-4 py-5 text-[15px] leading-[22px] text-[#606060]">
                  <ShortsIcon className="size-6 shrink-0 opacity-60" />
                  {shorts.empty}
                </p>
              )}
            </section>
          ) : null}

          <section aria-labelledby="latest-heading" className="mt-4 lg:mt-6">
            <h2 id="latest-heading" className="sr-only">{tabs.latest}</h2>
            <VideoBrowser videos={videos} copy={list} channel={channel} />
          </section>

          {shownSeries.length ? (
            <section id="series" aria-labelledby="series-heading" className="mt-12 scroll-mt-24 lg:mt-16">
              <h2 id="series-heading" className="font-heading text-[20px] leading-7 font-bold text-ink-black">{tabs.series}</h2>
              <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {shownSeries.map((s, i) => (
                  <li key={s.slug} {...reveal("card", (i % 4) * 100)}>
                    <PlaylistCard series={s} firstYoutubeId={inSeriesOrder(all.filter((v) => v.series?.slug === s.slug))[0]?.youtubeId} label={channel.videosLabel} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
