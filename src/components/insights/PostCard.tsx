import Link from "next/link";
import { ReadMoreArrowIcon } from "@/components/common/Icons";
import MediaImage from "@/components/common/MediaImage";
import { cn } from "@/components/common/helper";
import type { PostSummary } from "@/types/insights";

/**
 * Figma card: 350px wide, 18px padding, 1px #e6e6e6 border, image 314x289 (r16) with a category pill, title Britti 20/24,
 * "Read More" link. The whole card is clickable (the link stretches over it).
 */
export default function PostCard({ post, readMoreLabel, className }: { post: PostSummary; readMoreLabel: string; className?: string }) {
  const label = readMoreLabel.replace(/\s*[→➔➜]\s*$/, "");
  return (
    <article
      className={cn(
        "group relative mx-auto h-full w-full max-w-[350px] rounded-2xl border border-[#e6e6e6] bg-white p-[18px] shadow-[0_18px_16.1px_#00000008] transition-[box-shadow,transform] duration-300 hover:shadow-[0_23px_26.3px_#0E3EB530] focus-within:shadow-[0_23px_26.3px_#0E3EB530]",
        className,
      )}
    >
      <div className="relative">
        <MediaImage image={post.image} aspect="314 / 289" sizes="(min-width: 1024px) 314px, (min-width: 640px) 45vw, 90vw" className="rounded-2xl" />
        <span className="absolute top-1.5 left-1.5 rounded-full bg-white px-4 py-px text-[18px] leading-[27px] font-medium text-[#111]/80 shadow-[0px_7px_9.6px_0px_#0C308B75]">{post.category}</span>
      </div>
      <h3 className="font-heading mt-[15px] text-[20px] leading-6 font-semibold text-ink-black">{post.title}</h3>
      <Link
        href={`/insights/${post.slug}`}
        className="mt-[13px] inline-flex items-center gap-1.5 text-[16px] leading-[20.8px] font-medium text-brand-sky-text after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {label}
        <ReadMoreArrowIcon />
        <span className="sr-only">: {post.title}</span>
      </Link>
    </article>
  );
}
