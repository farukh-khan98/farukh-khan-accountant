import Link from "next/link";
import MediaImage from "@/components/common/MediaImage";
import { formatDate } from "@/lib/insights";
import { levelLabel, thumbnailUrl } from "@/lib/videos";
import type { VideoSummary } from "@/types/videos";
import { DurationBadge } from "./VideoCard";

/**
 * "Up next" item. Desktop: YouTube's side list (small picture left, text right). Tablet: a bigger picture. Phone: a full
 * width picture with the text below, like YouTube's mobile app.
 */
export default function VideoRow({ video, channelName }: { video: VideoSummary; channelName: string }) {
  return (
    <Link href={`/videos/${video.slug}`} prefetch={false} className="group flex flex-col gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:flex-row">
      <div className="relative shrink-0 overflow-hidden bg-[#eef3ff] max-sm:-mx-5 sm:w-[240px] sm:rounded-lg lg:w-[168px]">
        <MediaImage image={{ src: thumbnailUrl(video.youtubeId), alt: "", width: 480, height: 360 }} aspect="16 / 9" sizes="(min-width: 1024px) 168px, (min-width: 640px) 240px, 100vw" />
        <DurationBadge seconds={video.durationSeconds} />
      </div>
      <div className="min-w-0 sm:py-0.5">
        <h3 className="font-heading line-clamp-2 text-[16px] leading-[22px] font-semibold text-ink-black transition-colors group-hover:text-brand lg:text-[15px] lg:leading-5">{video.title}</h3>
        <p className="mt-1 text-[13px] leading-[18px] text-[#606060]">{channelName}</p>
        <p className="text-[13px] leading-[18px] text-[#606060]">
          {levelLabel(video.level)} · {formatDate(video.publishedAt)}
        </p>
      </div>
    </Link>
  );
}
