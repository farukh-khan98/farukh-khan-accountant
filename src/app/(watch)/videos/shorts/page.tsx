import type { Metadata } from "next";
import JsonLd from "@/components/common/JsonLd";
import ShortsViewer from "@/components/videos/ShortsViewer";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { onlyShorts } from "@/lib/videos";
import { getVideos, getVideosPage } from "@/sanity/lib/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const [page, all] = await Promise.all([getVideosPage(), getVideos()]);
  const { seoTitle: title, seoDescription: description } = page.shorts;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/videos/shorts" },
    // an empty Shorts page is not worth a place in Google
    ...(onlyShorts(all).length ? {} : { robots: { index: false, follow: true } }),
    openGraph: { type: "website", siteName: "Farukh Khan", title, description, locale: "en_IN", url: "/videos/shorts" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ShortsPage() {
  const [all, page] = await Promise.all([getVideos(), getVideosPage()]);
  const videos = onlyShorts(all);
  const { shorts } = page;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${absoluteUrl("/videos/shorts")}#page`,
    url: absoluteUrl("/videos/shorts"),
    name: shorts.seoTitle,
    description: shorts.seoDescription,
    inLanguage: "hi-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    ...(videos.length
      ? { mainEntity: { "@type": "ItemList", itemListElement: videos.slice(0, 20).map((v, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/videos/${v.slug}`), name: v.title })) } }
      : {}),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <ShortsViewer videos={videos} copy={shorts} playLabel={page.detail.playLabel} channel={page.channel} />
    </>
  );
}
