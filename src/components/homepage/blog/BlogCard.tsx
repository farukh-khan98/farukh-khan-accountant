import Link from "next/link";
import { ReadMoreArrowIcon } from "@/components/common/Icons";
import MediaImage from "@/components/common/MediaImage";
import type { BlogPost } from "@/types/home";

/**
 * 350px card, 18px padding, 1px #e6e6e6 border, image 314x289 (r16) with tag pill,
 * title Britti 20/24, "Read More" Inter Tight 500 16/130% #0088ff.
 * Shadows: inactive 0 18 16.1 #00000008, active 0 23 26.3 #0E3EB530 (same size — only the shadow changes).
 */
export default function BlogCard({ post, readMoreLabel }: { post: BlogPost; readMoreLabel: string }) {
  // The label may still carry a typed "→"; the arrow is drawn as an icon instead.
  const label = readMoreLabel.replace(/\s*[→➔➜]\s*$/, "");
  return (
    <article className="h-full w-[min(350px,82vw)] rounded-2xl border border-[#e6e6e6] bg-white p-[18px] shadow-[0_18px_16.1px_#00000008] transition-shadow duration-300 group-data-[active=true]:shadow-[0_23px_26.3px_#0E3EB530] sm:w-[350px]">
      <div className="relative">
        <MediaImage image={post.image} aspect="314 / 289" sizes="314px" className="rounded-2xl" />
        <span className="absolute top-1.5 left-1.5 rounded-full bg-white px-4 py-px text-[18px] leading-[27px] font-medium text-[#111]/80 shadow-sm">
          {post.tag}
        </span>
      </div>
      <h3 className="font-heading mt-[15px] text-[20px] leading-6 font-semibold text-ink-black">{post.title}</h3>
      <Link
        href={post.href}
        className="mt-[13px] inline-flex items-center gap-1.5 text-[16px] leading-[20.8px] font-medium text-brand-sky-text hover:opacity-80"
      >
        {label}
        <ReadMoreArrowIcon />
      </Link>
    </article>
  );
}
