"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoChannel, VideosPageData } from "@/data/videos";
import { levelLabel, thumbnailUrl, watchUrl } from "@/lib/videos";
import type { VideoSummary } from "@/types/videos";
import ChannelAvatar from "./ChannelAvatar";
import PlayBadge, { ExternalPlayIcon, InfoIcon, ShortsIcon } from "./PlayIcon";
import ShareButton from "./ShareButton";
import VideoPlayer from "./VideoPlayer";

type ShortsCopy = VideosPageData["shorts"];

/** Round action button: dark glass over the video on phones, a grey circle beside it on larger screens. */
const action = "grid size-12 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors group-hover:bg-black/60 sm:bg-[#f2f2f2] sm:text-ink-black sm:backdrop-blur-none sm:group-hover:bg-[#e5e5e5]";
const item = "group flex flex-col items-center gap-1 rounded-xl p-0.5 focus-visible:outline-2 focus-visible:outline-white sm:focus-visible:outline-brand";
const actionLabel = "text-[12px] leading-4 font-medium text-white drop-shadow sm:text-ink-black sm:drop-shadow-none";

/**
 * Shorts-style player: one tall video per screen, snapping as you swipe or scroll (arrow keys and the side buttons work
 * too). Nothing loads from YouTube until the first tap on play; after that each video starts when you reach it. Only
 * one player exists at a time.
 * The address keeps the current video (#slug), so a Short can be shared or reopened.
 */
export default function ShortsViewer({ videos, copy, playLabel, channel }: { videos: VideoSummary[]; copy: ShortsCopy; playLabel: string; channel: Pick<VideoChannel, "name" | "avatar"> }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(false);

  const goTo = useCallback((i: number, smooth = true) => {
    const el = scroller.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto", block: "start" });
  }, []);

  // open at the video named in the address (#slug)
  useEffect(() => {
    const slug = decodeURIComponent(window.location.hash.slice(1));
    const i = slug ? videos.findIndex((v) => v.slug === slug) : -1;
    if (i > 0) goTo(i, false);
  }, [videos, goTo]);

  // which video fills the screen
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root, threshold: 0.6 },
    );
    Array.from(root.children).forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, [videos]);

  // keep the address on the current video
  useEffect(() => {
    const v = videos[active];
    if (v && window.location.hash !== `#${v.slug}`) window.history.replaceState(null, "", `#${v.slug}`);
  }, [active, videos]);

  // arrow keys / j k move between videos
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        goTo(Math.min(active + 1, videos.length - 1));
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        goTo(Math.max(active - 1, 0));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, videos.length, goTo]);

  return (
    <div className="relative h-dvh bg-black sm:bg-white">
      <h1 className="sr-only">{copy.heading}</h1>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-gradient-to-b from-black/50 to-transparent p-3 sm:bg-none sm:p-4">
        <Link href="/videos" prefetch={false} aria-label={copy.close} className="pointer-events-auto grid size-10 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white sm:text-ink-black sm:hover:bg-[#f2f2f2] sm:focus-visible:outline-brand">
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 8 12l7 7" />
          </svg>
        </Link>
        <p aria-hidden className="font-heading flex items-center gap-1.5 text-[18px] font-bold text-white sm:text-ink-black">
          <ShortsIcon className="size-6" />
          {copy.heading}
        </p>
      </div>

      {videos.length ? (
        <div ref={scroller} className="h-dvh snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {videos.map((v, i) => {
            const isActive = i === active;
            const playing = started && isActive;
            const near = Math.abs(i - active) <= 1;
            return (
              <section key={v.slug} id={v.slug} data-index={i} aria-label={v.title} className="flex h-dvh snap-start snap-always items-center justify-center sm:py-4">
                <div className="flex h-full items-end gap-4">
                  {/* the tall frame */}
                  <div className="relative h-full w-screen overflow-hidden bg-black sm:aspect-[9/16] sm:w-auto sm:rounded-2xl">
                    {playing ? (
                      // on phones the player leaves a strip above and below it, so a swipe there still moves to the next Short
                      <div className="absolute inset-x-0 top-14 bottom-24 sm:inset-0">
                        <VideoPlayer key={v.slug} youtubeId={v.youtubeId} title={v.title} playLabel={playLabel} autoStart shape="fill" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setStarted(true);
                          setActive(i);
                        }}
                        aria-label={`${playLabel}: ${v.title}`}
                        className="group absolute inset-0 grid place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
                      >
                        {/* YouTube's picture of a Short is the tall frame in the middle of a wide image: filling the frame shows exactly it */}
                        {near ? <Image src={thumbnailUrl(v.youtubeId)} alt="" fill priority={i === 0} sizes="(min-width: 640px) 640px, 240vw" quality={75} className="object-cover" /> : null}
                        <span className="relative">
                          <PlayBadge className="size-16" />
                        </span>
                      </button>
                    )}

                    {/* title over the bottom of the frame (hidden while YouTube's own controls show) */}
                    <div hidden={playing} className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-4 pt-16 pb-5 pr-20 text-white sm:pr-4">
                      <div className="flex items-center gap-2">
                        <ChannelAvatar avatar={channel.avatar} className="size-8" sizes="32px" />
                        <span className="text-[14px] font-semibold">{channel.name}</span>
                      </div>
                      <h2 className="font-heading mt-2 line-clamp-2 text-[16px] leading-[22px] font-semibold">{v.title}</h2>
                      <p className="mt-1 text-[13px] leading-[18px] text-white/85">
                        {levelLabel(v.level)}
                        {v.topics.map((t) => ` #${t.replace(/\s+/g, "")}`).join("")}
                      </p>
                    </div>

                    {/* actions over the video on phones */}
                    <div className={`absolute flex items-center gap-3 sm:hidden ${playing ? "inset-x-0 bottom-2 justify-center gap-8" : "right-2 bottom-20 flex-col"}`}>
                      <Actions video={v} copy={copy} />
                    </div>
                  </div>

                  {/* actions beside the video on larger screens */}
                  <div className="hidden flex-col items-center gap-4 pb-2 sm:flex">
                    <Actions video={v} copy={copy} />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid h-dvh place-items-center px-6 text-center">
          <div className="flex max-w-[420px] flex-col items-center gap-5">
            <ShortsIcon className="size-14" />
            <p className="text-lead text-white sm:text-ink-black">{copy.empty}</p>
            <Link href="/videos" prefetch={false} className="inline-flex h-10 items-center rounded-full bg-white px-5 text-[15px] font-medium text-ink-black transition-colors hover:bg-[#e5e5e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:bg-ink-black sm:text-white sm:hover:bg-[#272727]">
              {copy.watchVideos}
            </Link>
          </div>
        </div>
      )}

      {/* previous / next, desktop */}
      {videos.length > 1 ? (
        <div className="absolute top-1/2 right-6 hidden -translate-y-1/2 flex-col gap-4 lg:flex">
          <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label={copy.previous} className="grid size-14 place-items-center rounded-full bg-[#f2f2f2] text-ink-black transition-colors hover:bg-[#e5e5e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40">
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
          <button type="button" onClick={() => goTo(active + 1)} disabled={active === videos.length - 1} aria-label={copy.next} className="grid size-14 place-items-center rounded-full bg-[#f2f2f2] text-ink-black transition-colors hover:bg-[#e5e5e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40">
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12l7 7 7-7" />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Details (full watch page), Share and YouTube buttons for one Short. */
function Actions({ video, copy }: { video: VideoSummary; copy: ShortsCopy }) {
  return (
    <>
      <Link href={`/videos/${video.slug}`} prefetch={false} className={item} aria-label={`${copy.details}: ${video.title}`}>
        <span className={action}>
          <InfoIcon className="size-6" />
        </span>
        <span aria-hidden className={actionLabel}>{copy.details}</span>
      </Link>
      <ShareButton path={`/videos/shorts#${video.slug}`} title={video.title} label={copy.share} copiedLabel={copy.copied} className={item} iconWrapClassName={action} iconClassName="size-6" labelClassName={actionLabel} />
      <a href={watchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer" className={item}>
        <span className={action}>
          <ExternalPlayIcon className="size-6" />
        </span>
        <span className={actionLabel}>{copy.youtube}</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </>
  );
}
