import Link from "next/link";
import { ReadMoreArrowIcon } from "@/components/common/Icons";
import MediaImage from "@/components/common/MediaImage";
import { cn } from "@/components/common/helper";
import { formatDuration, levelLabel, thumbnailUrl } from "@/lib/videos";
import type { VideoSummary } from "@/types/videos";
import PlayBadge from "./PlayIcon";

/**
 * The Insights card (350px, 18px padding, 1px #e6e6e6 border, rounded 16) with a 16:9 YouTube picture, a play button,
 * a level pill and the length. The whole card is one link (it stretches over the card).
 */
export default function VideoCard({ video, watchLabel, className }: { video: VideoSummary; watchLabel: string; className?: string }) {
  const length = formatDuration(video.durationSeconds);
  return (
    <article
      className={cn(
        "group relative mx-auto h-full w-full max-w-[350px] rounded-2xl border border-[#e6e6e6] bg-white p-[18px] shadow-[0_18px_16.1px_#00000008] transition-[box-shadow,transform] duration-300 hover:shadow-[0_23px_26.3px_#0E3EB530] focus-within:shadow-[0_23px_26.3px_#0E3EB530]",
        className,
      )}
    >
      <div className="relative">
        <MediaImage
          image={{ src: thumbnailUrl(video.youtubeId), alt: "", width: 480, height: 360 }}
          aspect="16 / 9"
          sizes="(min-width: 1024px) 314px, (min-width: 640px) 45vw, 90vw"
          className="rounded-2xl bg-[#eef3ff]"
        />
        <span className="absolute inset-0 grid place-items-center">
          <PlayBadge className="size-14" />
        </span>
        <span className="absolute top-1.5 left-1.5 rounded-full bg-white px-4 py-px text-[18px] leading-[27px] font-medium text-[#111]/80 shadow-[0px_7px_9.6px_0px_#0C308B75]">{levelLabel(video.level)}</span>
        {length ? <span className="absolute right-2 bottom-2 rounded-md bg-black/75 px-2 py-0.5 text-[14px] leading-5 font-medium text-white">{length}</span> : null}
      </div>
      {video.topics.length ? <p className="mt-[15px] text-[14px] leading-5 font-medium tracking-wide text-brand-sky-text uppercase">{video.topics.join(" · ")}</p> : null}
      <h3 className={cn("font-heading text-[20px] leading-6 font-semibold text-ink-black", video.topics.length ? "mt-1.5" : "mt-[15px]")}>{video.title}</h3>
      <Link
        href={`/videos/${video.slug}`}
        className="mt-[13px] inline-flex items-center gap-1.5 text-[16px] leading-[20.8px] font-medium text-brand-sky-text after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {watchLabel}
        <ReadMoreArrowIcon />
        <span className="sr-only">: {video.title}</span>
      </Link>
    </article>
  );
}
