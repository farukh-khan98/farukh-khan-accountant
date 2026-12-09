import Image from "next/image";
import Link from "next/link";
import { levelLabel, thumbnailUrl } from "@/lib/videos";
import type { VideoSummary } from "@/types/videos";

/**
 * A tall 9:16 card for the Shorts shelf, filled with the video's picture (YouTube's picture of a vertical Short sits in
 * the middle of a wide frame, so filling the card shows exactly the Short). Opens the Shorts player at this video.
 */
export default function ShortCard({ video }: { video: VideoSummary }) {
  const src = thumbnailUrl(video.youtubeId);
  return (
    <Link href={`/videos/shorts#${video.slug}`} prefetch={false} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
      <div className="relative aspect-[9/16] overflow-hidden rounded-xl bg-[#111]">
        <Image src={src} alt="" fill sizes="(min-width: 640px) 400px, 85vw" quality={65} className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transition-none" />
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
      </div>
      <h3 className="font-heading mt-2 line-clamp-2 text-[15px] leading-5 font-semibold text-ink-black transition-colors group-hover:text-brand">{video.title}</h3>
      <p className="mt-0.5 text-[13px] leading-[18px] text-[#606060]">{levelLabel(video.level)}</p>
    </Link>
  );
}
