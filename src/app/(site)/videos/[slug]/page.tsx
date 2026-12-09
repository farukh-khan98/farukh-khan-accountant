import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/common/JsonLd";
import SectionHeading from "@/components/common/SectionHeading";
import { after, reveal } from "@/components/common/helper";
import { FigmaCalendarIcon, FigmaClockIcon } from "@/components/insights/InsightIcons";
import VideoCard from "@/components/videos/VideoCard";
import VideoPlayer from "@/components/videos/VideoPlayer";
import { videosData } from "@/data/videos";
import { formatDate } from "@/lib/insights";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { embedUrl, formatDuration, inSeriesOrder, isoDuration, isYoutubeId, levelLabel, relatedVideos, thumbnailUrl, watchUrl } from "@/lib/videos";
import { getVideo, getVideos } from "@/sanity/lib/fetch";

/** At least one path is needed to build the route; with no videos yet it is a placeholder that shows "not found". */
export async function generateStaticParams() {
  const videos = await getVideos();
  return videos.length ? videos.map((v) => ({ slug: v.slug })) : [{ slug: "coming-soon" }];
}

export async function generateMetadata({ params }: PageProps<"/videos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideo(slug);
  if (!video || !isYoutubeId(video.youtubeId)) return { title: "Video not found", robots: { index: false } };

  const title = video.seo?.title || video.title;
  const description = video.seo?.description || video.description || undefined;
  const path = `/videos/${video.slug}`;
  const picture = [{ url: thumbnailUrl(video.youtubeId), width: 480, height: 360, alt: video.title }];
  const image = picture;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "video.other",
      siteName: "Farukh Khan",
      title,
      description,
      locale: "hi_IN",
      url: path,
      images: image,
    },
    twitter: { card: "summary_large_image", title, description, images: image.map((i) => i.url) },
  };
}

export default function VideoPage({ params }: PageProps<"/videos/[slug]">) {
  // `params` is read inside <Suspense> so a video added by the automation can open without a redeploy.
  return (
    <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
      <Video params={params} />
    </Suspense>
  );
}

async function Video({ params }: { params: PageProps<"/videos/[slug]">["params"] }) {
  const { slug } = await params;
  const [video, videos] = await Promise.all([getVideo(slug), getVideos()]);
  if (!video || !isYoutubeId(video.youtubeId)) notFound();

  const { detail, list } = videosData;
  const url = absoluteUrl(`/videos/${video.slug}`);
  const related = relatedVideos(video, videos, 3);
  const episodes = video.series ? inSeriesOrder(videos.filter((v) => v.series?.slug === video.series?.slug)) : [];
  const length = formatDuration(video.durationSeconds);
  const points = (video.summary ?? "").split("\n").map((l) => l.replace(/^[\s•\-*]+/, "").trim()).filter(Boolean);
  const description = video.seo?.description || video.description;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        "@id": `${url}#video`,
        mainEntityOfPage: url,
        name: video.title,
        description,
        thumbnailUrl: [thumbnailUrl(video.youtubeId)],
        uploadDate: video.publishedAt,
        duration: isoDuration(video.durationSeconds),
        embedUrl: embedUrl(video.youtubeId),
        contentUrl: watchUrl(video.youtubeId),
        inLanguage: "hi-IN",
        keywords: video.topics.length ? video.topics.join(", ") : undefined,
        transcript: video.transcript || undefined,
        author: { "@type": "Person", name: "Farukh Khan", url: absoluteUrl("/about") },
        publisher: { "@id": `${siteUrl}/#business` },
        isPartOf: video.series ? { "@type": "CreativeWorkSeries", name: video.series.title, url: absoluteUrl(`/videos/series/${video.series.slug}`) } : { "@id": `${siteUrl}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Videos", item: absoluteUrl("/videos") },
          { "@type": "ListItem", position: 3, name: video.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <article className="container-x pt-[104px] lg:pt-[174px]">
        <div className="mx-auto max-w-[900px]">
          <Link href="/videos" prefetch={false} className="intro inline-flex text-[16px] leading-6 font-medium text-brand-sky-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            ← {detail.backLabel}
          </Link>
          <header className="mt-4">
            <h1 style={after(100)} className="intro font-heading text-[32px] leading-[40px] font-semibold text-ink-black lg:text-[54px] lg:leading-[68px]">
              {video.title}
            </h1>
            <div style={after(250)} className="intro mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[18px] leading-[27px] text-ink-black lg:mt-6">
              <span className="flex items-center gap-2.5">
                <FigmaCalendarIcon />
                <time dateTime={video.publishedAt}>{formatDate(video.publishedAt)}</time>
              </span>
              {length ? (
                <span className="flex items-center gap-2.5">
                  <FigmaClockIcon />
                  {length}
                </span>
              ) : null}
              <span className="rounded-full bg-[#eef3ff] px-4 py-px text-[16px] leading-[27px] font-medium text-brand">{levelLabel(video.level)}</span>
              {video.topics.map((t) => (
                <span key={t} className="rounded-full border border-[#e6e6e6] px-4 py-px text-[16px] leading-[27px] text-[#111]/80">{t}</span>
              ))}
            </div>
          </header>

          <div {...reveal("image")} className="intro-rise mt-5 lg:mt-6">
            <VideoPlayer youtubeId={video.youtubeId} title={video.title} playLabel={detail.playLabel} />
            <p className="mt-3 text-[14px] leading-5 text-[#555]">
              {detail.privacyNote}{" "}
              <a href={watchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-sky-text underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                {detail.watchOnYoutube}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-6 lg:mt-8 lg:gap-8">
            {video.description ? <p {...reveal("up")} className="text-lead whitespace-pre-line text-ink-black">{video.description}</p> : null}

            {points.length ? (
              <section {...reveal("up")} aria-labelledby="video-points" className="rounded-2xl border border-[#e6e6e6] bg-[#f6f9ff] p-5 lg:p-7">
                <h2 id="video-points" className="font-heading text-[22px] leading-7 font-semibold text-ink-black">{detail.summaryLabel}</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-[18px] leading-[27px] text-ink-black marker:text-brand">
                  {points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {video.transcript ? (
              <details {...reveal("up")} className="group rounded-2xl border border-[#e6e6e6] bg-white p-5 lg:p-7">
                <summary className="cursor-pointer font-heading text-[22px] leading-7 font-semibold text-ink-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">{detail.transcriptLabel}</summary>
                <p className="mt-4 whitespace-pre-line text-[18px] leading-[27px] text-ink-black">{video.transcript}</p>
              </details>
            ) : null}

            {video.series && episodes.length > 1 ? (
              <section {...reveal("up")} aria-labelledby="video-series" className="rounded-2xl border border-[#e6e6e6] bg-white p-5 lg:p-7">
                <p className="text-[14px] leading-5 font-medium tracking-wide text-brand-sky-text uppercase">{detail.seriesLabel}</p>
                <h2 id="video-series" className="font-heading mt-1 text-[22px] leading-7 font-semibold text-ink-black">
                  <Link href={`/videos/series/${video.series.slug}`} prefetch={false} className="hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">{video.series.title}</Link>
                </h2>
                <ol className="mt-4 divide-y divide-[#e6e6e6]">
                  {episodes.map((e, i) => (
                    <li key={e.slug}>
                      <Link
                        href={`/videos/${e.slug}`}
                        prefetch={false}
                        aria-current={e.slug === video.slug ? "page" : undefined}
                        className={`flex gap-3 py-3 text-[17px] leading-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${e.slug === video.slug ? "font-semibold text-brand" : "text-ink-black hover:text-brand"}`}
                      >
                        <span className="w-7 shrink-0 text-[#777]">{e.episode ?? i + 1}.</span>
                        <span>{e.title}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
          </div>
        </div>
      </article>

      {related.length ? (
        <section className="container-x mt-[var(--section-gap)] pb-[var(--section-gap)]">
          <div className="mx-auto flex max-w-[575px] flex-col items-center gap-4 text-center">
            <SectionHeading heading={detail.relatedHeading} />
            <p {...reveal("up", 250)} className="text-lead">
              {detail.relatedDescription}
            </p>
          </div>
          <ul className="mx-auto mt-10 grid max-w-[1098px] grid-cols-1 justify-center gap-6 sm:grid-cols-2 lg:mt-[41px] lg:grid-cols-[repeat(3,minmax(0,350px))]">
            {related.map((v, i) => (
              <li key={v.slug} {...reveal("card", i * 120)}>
                <VideoCard video={v} watchLabel={list.watchLabel} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="pb-[var(--section-gap)]" />
      )}
    </>
  );
}
