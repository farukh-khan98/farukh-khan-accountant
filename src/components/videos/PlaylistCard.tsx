import Link from "next/link";
import MediaImage from "@/components/common/MediaImage";
import { levelLabel, thumbnailUrl } from "@/lib/videos";
import type { VideoSeries } from "@/types/videos";

/** A series shown like a YouTube playlist: stacked picture of its first episode with the episode count on it. */
export default function PlaylistCard({ series, firstYoutubeId, label }: { series: VideoSeries; firstYoutubeId?: string; label: string }) {
  return (
    <Link href={`/videos/series/${series.slug}`} prefetch={false} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
      <div className="relative pt-3">
        <span aria-hidden className="absolute inset-x-6 top-0 h-6 rounded-t-lg bg-[#c9d6f2]" />
        <span aria-hidden className="absolute inset-x-3 top-1.5 h-6 rounded-t-lg bg-[#a9bde9]" />
        <div className="relative overflow-hidden rounded-xl bg-[#eef3ff]">
          {firstYoutubeId ? (
            <MediaImage image={{ src: thumbnailUrl(firstYoutubeId), alt: "", width: 480, height: 360 }} aspect="16 / 9" sizes="(min-width: 1024px) 300px, (min-width: 640px) 47vw, 100vw" imgClassName="transition-transform duration-500 group-hover:scale-[1.04]" />
          ) : (
            <div className="aspect-video" />
          )}
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[12px] leading-4 font-semibold text-white">
            <svg aria-hidden viewBox="0 0 24 24" className="size-3.5" fill="currentColor">
              <path d="M4 6h12v2H4zm0 5h12v2H4zm0 5h8v2H4zm12 0v-4l5 3-5 3z" />
            </svg>
            {series.count} {label}
          </span>
        </div>
      </div>
      <h3 className="font-heading mt-3 line-clamp-2 text-[16px] leading-[22px] font-semibold text-ink-black group-hover:text-brand">{series.title}</h3>
      <p className="mt-1 text-[14px] leading-5 text-[#606060]">{levelLabel(series.level)}</p>
    </Link>
  );
}
