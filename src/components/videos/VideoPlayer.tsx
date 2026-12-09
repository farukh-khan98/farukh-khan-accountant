"use client";

import { useState } from "react";
import MediaImage from "@/components/common/MediaImage";
import { embedUrl, thumbnailUrl } from "@/lib/videos";
import PlayBadge from "./PlayIcon";

/**
 * Click-to-load YouTube player. Until the visitor presses play the page only holds a picture, so nothing from YouTube
 * loads (fast, and no cookies). Then the privacy-friendly youtube-nocookie player replaces it and starts at once.
 */
export default function VideoPlayer({ youtubeId, title, playLabel }: { youtubeId: string; title: string; playLabel: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-ink-black shadow-[0_18px_30px_-14px_rgb(14_62_181/0.35)]">
      {playing ? (
        <iframe
          src={`${embedUrl(youtubeId)}?autoplay=1&rel=0&playsinline=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`${playLabel}: ${title}`} className="group absolute inset-0 grid size-full cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
          <MediaImage image={{ src: thumbnailUrl(youtubeId), alt: "", width: 480, height: 360 }} aspect="16 / 9" priority sizes="(min-width: 1024px) 744px, 92vw" className="absolute inset-0 size-full" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
          <span className="relative">
            <PlayBadge />
          </span>
        </button>
      )}
    </div>
  );
}
