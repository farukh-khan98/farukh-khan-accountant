"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/components/common/helper";
import { embedUrl, thumbnailUrl } from "@/lib/videos";
import PlayBadge from "./PlayIcon";

/**
 * Click-to-load YouTube player. Until the visitor presses play the page only holds a picture, so nothing from YouTube
 * loads (fast, and no cookies). Then the privacy-friendly youtube-nocookie player replaces it and starts at once.
 * `autoStart` shows the player at once (used after the visitor has already pressed play once).
 * `shape`: "wide" 16:9 box, "tall" 9:16 box for a Short, "fill" takes the size of its parent.
 */
export default function VideoPlayer({ youtubeId, title, playLabel, className, sizes = "(min-width: 1024px) 860px, 100vw", priority = true, autoStart = false, shape = "wide" }: { youtubeId: string; title: string; playLabel: string; className?: string; sizes?: string; priority?: boolean; autoStart?: boolean; shape?: "wide" | "tall" | "fill" }) {
  const [playing, setPlaying] = useState(autoStart);
  const src = thumbnailUrl(youtubeId);

  return (
    <div className={cn("relative w-full overflow-hidden bg-black", shape === "wide" ? "aspect-video" : shape === "tall" ? "aspect-[9/16]" : "h-full", className)}>
      {playing ? (
        <iframe
          src={`${embedUrl(youtubeId)}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`${playLabel}: ${title}`} className="group absolute inset-0 grid size-full cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
          <Image src={src} alt="" fill priority={priority} sizes={sizes} quality={75} className="object-cover" />
          <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/20" aria-hidden />
          <span className="relative">
            <PlayBadge className="size-16 lg:size-[72px]" />
          </span>
        </button>
      )}
    </div>
  );
}
