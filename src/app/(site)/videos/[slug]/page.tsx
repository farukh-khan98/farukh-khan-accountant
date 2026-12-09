import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/common/JsonLd";
import { after, reveal } from "@/components/common/helper";
import MediaImage from "@/components/common/MediaImage";
import ChannelAvatar from "@/components/videos/ChannelAvatar";
import { ExternalPlayIcon, ShortsIcon } from "@/components/videos/PlayIcon";
import ShareButton from "@/components/videos/ShareButton";
import VideoDescription from "@/components/videos/VideoDescription";
import VideoRow from "@/components/videos/VideoRow";
import VideoPlayer from "@/components/videos/VideoPlayer";
import { formatDate } from "@/lib/insights";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { embedUrl, formatDuration, inSeriesOrder, onlyShorts, onlyVideos, isoDuration, isYoutubeId, levelLabel, relatedVideos, thumbnailUrl, watchUrl } from "@/lib/videos";
import { getVideo, getVideos, getVideosPage } from "@/sanity/lib/fetch";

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
  const [video, videos, page] = await Promise.all([getVideo(slug), getVideos(), getVideosPage()]);
  if (!video || !isYoutubeId(video.youtubeId)) notFound();

  const { detail, channel } = page;
  const url = absoluteUrl(`/videos/${video.slug}`);
  const isShort = video.format === "short";
  // "Up next" keeps to the same kind (Shorts with Shorts), unless there is nothing else of that kind yet
  const sameKind = isShort ? onlyShorts(videos) : onlyVideos(videos);
  const related = relatedVideos(video, sameKind.length > 1 ? sameKind : videos, 10);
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

  const pill = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#f2f2f2] px-4 text-[14px] font-medium text-ink-black transition-colors hover:bg-[#e5e5e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

  return (
    <>
      <JsonLd data={structuredData} />
      <div className="container-x pt-[88px] pb-[var(--section-gap)] lg:pt-[120px]">
        <div className="mx-auto grid max-w-[1400px] gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_402px]">
          <article className="min-w-0">
            {isShort ? (
              <div className="intro-rise mx-auto max-w-[400px] max-sm:-mx-5">
                <VideoPlayer youtubeId={video.youtubeId} title={video.title} playLabel={detail.playLabel} shape="tall" sizes="400px" className="sm:rounded-xl" />
              </div>
            ) : (
              <div className="intro-rise max-sm:-mx-5">
                <VideoPlayer youtubeId={video.youtubeId} title={video.title} playLabel={detail.playLabel} className="sm:rounded-xl" />
              </div>
            )}

            <h1 style={after(120)} className="intro font-heading mt-3 text-[18px] leading-[26px] font-bold text-ink-black sm:text-[20px] sm:leading-7">
              {video.title}
            </h1>

            <div style={after(200)} className="intro mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <ChannelAvatar avatar={channel.avatar} className="size-10" />
                <div className="min-w-0 leading-5">
                  <p className="truncate text-[16px] font-semibold text-ink-black">{channel.name}</p>
                  <p className="truncate text-[12px] text-[#606060]">{channel.handle}</p>
                </div>
                <a href={`${channel.url}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex h-9 shrink-0 items-center rounded-full bg-ink-black px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#272727] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:ml-3">
                  {channel.subscribeLabel}
                  <span className="sr-only"> (opens YouTube in a new tab)</span>
                </a>
              </div>
              <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                <ShareButton path={`/videos/${video.slug}`} title={video.title} label={detail.shareLabel} copiedLabel={detail.copiedLabel} className={pill} iconClassName="size-[18px]" />
                {isShort ? (
                  <Link href={`/videos/shorts#${video.slug}`} prefetch={false} className={pill}>
                    <ShortsIcon className="size-[18px]" />
                    {detail.shortsLabel}
                  </Link>
                ) : null}
                <a href={watchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer" className={pill}>
                  <ExternalPlayIcon className="size-[18px]" />
                  {detail.watchOnYoutube}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>

            <div style={after(280)} className="intro mt-4">
              <VideoDescription
                moreLabel={detail.moreLabel}
                lessLabel={detail.lessLabel}
                expandable={points.length > 0 || Boolean(video.transcript) || (video.description?.length ?? 0) > 180}
                meta={
                  <p className="flex flex-wrap gap-x-2">
                    <span>{formatDate(video.publishedAt)}</span>
                    <span>{levelLabel(video.level)}</span>
                    {length ? <span>{length}</span> : null}
                    {video.topics.map((t) => (
                      <span key={t} className="text-brand">#{t.replace(/\s+/g, "")}</span>
                    ))}
                  </p>
                }
                preview={video.description ? <p className="whitespace-pre-line">{video.description}</p> : <p>{detail.privacyNote}</p>}
              >
                {points.length ? (
                  <section aria-labelledby="video-points" className="mt-4">
                    <h2 id="video-points" className="font-heading text-[16px] leading-6 font-semibold">{detail.summaryLabel}</h2>
                    <ul className="mt-1 list-disc space-y-1 pl-5 marker:text-brand">
                      {points.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {video.transcript ? (
                  <section aria-labelledby="video-transcript" className="mt-4">
                    <h2 id="video-transcript" className="font-heading text-[16px] leading-6 font-semibold">{detail.transcriptLabel}</h2>
                    <p className="mt-1 whitespace-pre-line">{video.transcript}</p>
                  </section>
                ) : null}
                {video.description ? <p className="mt-4 text-[#606060]">{detail.privacyNote}</p> : null}
              </VideoDescription>
            </div>
          </article>

          <aside aria-label={detail.upNextLabel} className="min-w-0">
            {video.series && episodes.length > 1 ? (
              <section aria-labelledby="video-series" className="mb-6 overflow-hidden rounded-xl border border-[#e5e5e5]">
                <div className="bg-[#f2f2f2] px-4 py-3">
                  <h2 id="video-series" className="font-heading text-[18px] leading-6 font-bold text-ink-black">
                    <Link href={`/videos/series/${video.series.slug}`} prefetch={false} className="hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">{video.series.title}</Link>
                  </h2>
                  <p className="text-[12px] leading-4 text-[#606060]">
                    {channel.name} · {episodes.findIndex((e) => e.slug === video.slug) + 1}/{episodes.length}
                  </p>
                </div>
                <ol className="max-h-[360px] overflow-y-auto py-1">
                  {episodes.map((e, i) => (
                    <li key={e.slug}>
                      <Link
                        href={`/videos/${e.slug}`}
                        prefetch={false}
                        aria-current={e.slug === video.slug ? "page" : undefined}
                        className={`flex items-center gap-2 px-3 py-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${e.slug === video.slug ? "bg-[#e8eefc]" : "hover:bg-[#f2f2f2]"}`}
                      >
                        <span className="w-5 shrink-0 text-center text-[12px] text-[#606060]">{e.slug === video.slug ? "▶" : i + 1}</span>
                        <span className="relative w-[100px] shrink-0 overflow-hidden rounded-md">
                          <MediaImage image={{ src: thumbnailUrl(e.youtubeId), alt: "", width: 480, height: 360 }} aspect="16 / 9" sizes="100px" />
                        </span>
                        <span className="line-clamp-2 text-[14px] leading-5 font-semibold text-ink-black">{e.title}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {related.length ? (
              <section aria-labelledby="video-next">
                <h2 id="video-next" className="font-heading mb-3 text-[18px] leading-6 font-bold text-ink-black">{detail.upNextLabel}</h2>
                <ul className="flex flex-col gap-6 sm:gap-3">
                  {related.map((v, i) => (
                    <li key={v.slug} {...reveal("card", Math.min(i, 5) * 60)}>
                      <VideoRow video={v} channelName={channel.name} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </>
  );
}
