import Link from "next/link";
import MediaImage from "@/components/common/MediaImage";
import { cn } from "@/components/common/helper";
import type { VideoChannel } from "@/data/videos";
import { formatDate } from "@/lib/insights";
import { formatDuration, levelLabel, thumbnailUrl } from "@/lib/videos";
import type { VideoSummary } from "@/types/videos";
import ChannelAvatar from "./ChannelAvatar";

/** Duration chip in the corner of a picture. */
export function DurationBadge({ seconds }: { seconds?: number }) {
  const length = formatDuration(seconds);
  return length ? <span className="absolute right-2 bottom-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[12px] leading-4 font-semibold text-white">{length}</span> : null;
}

/**
 * A video card like YouTube's grid: a wide 16:9 picture (edge to edge on phones, zooming a little on hover), then the
 * channel picture, the title (two lines at most), the channel name and a quiet line with level, topic and date.
 */
export default function VideoCard({ video, watchLabel, channel, className }: { video: VideoSummary; watchLabel: string; channel: Pick<VideoChannel, "name" | "avatar">; className?: string }) {
  return (
    <article className={cn("group", className)}>
      <Link href={`/videos/${video.slug}`} prefetch={false} className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
        <span className="sr-only">{watchLabel}: </span>
        <div className="relative overflow-hidden bg-[#eef3ff] max-sm:-mx-5 sm:rounded-xl">
          <MediaImage
            image={{ src: thumbnailUrl(video.youtubeId), alt: "", width: 480, height: 360 }}
            aspect="16 / 9"
            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 31vw, (min-width: 640px) 47vw, 100vw"
            imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
          />
          <DurationBadge seconds={video.durationSeconds} />
        </div>
        <div className="mt-3 flex gap-3">
          <ChannelAvatar avatar={channel.avatar} />
          <div className="min-w-0">
            <h3 className="font-heading line-clamp-2 text-[16px] leading-[22px] font-semibold text-ink-black transition-colors group-hover:text-brand">{video.title}</h3>
            <p className="mt-1 text-[14px] leading-5 text-[#606060]">{channel.name}</p>
            <p className="text-[14px] leading-5 text-[#606060]">
              {levelLabel(video.level)}
              {video.topics[0] ? ` · ${video.topics[0]}` : ""} · {formatDate(video.publishedAt)}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
