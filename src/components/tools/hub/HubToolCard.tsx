import Link from "next/link";
import { cn, reveal } from "@/components/common/helper";
import type { ToolDoc } from "@/types/tools";
import HubToolIcon from "./HubToolIcon";

interface HubToolCardProps {
  tool: ToolDoc;
  index?: number;
  className?: string;
  /** "scroll": rises in when scrolled to; "css": appears at once with a short stagger (after filtering). */
  animate?: "scroll" | "css";
}

const tag = "rounded-full px-2.5 text-[12px] leading-[22px] text-ink-black";

/** Figma card (292 x ~296): round icon, "New/Beta" + "Free" tags, title, text and an italic "Open Tool" link. */
export default function HubToolCard({ tool, index = 0, className, animate = "scroll" }: HubToolCardProps) {
  return (
    <Link
      href={`/tools/${tool.slug}`}
      prefetch={false}
      {...(animate === "scroll" ? reveal("card", index * 90) : {})}
      style={animate === "css" ? { animationDelay: `${index * 70}ms` } : undefined}
      className={cn(
        "group flex flex-col sm:min-h-[272px] rounded-[20px] border border-[#eceff5] bg-white px-4 pt-4 pb-5 shadow-[0_18px_34px_-18px_rgb(17_24_60/0.18)] transition-[border-color,box-shadow] duration-300 hover:border-brand hover:shadow-[0_22px_40px_-16px_rgb(18_86_255/0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99]",
        animate === "css" && "animate-[fk-note-in_0.45s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#e7eeff] text-brand transition-colors group-hover:bg-brand group-hover:text-white">
          <HubToolIcon slug={tool.slug} fallback={tool.icon} />
        </span>
        <span className="flex flex-wrap items-center justify-end gap-2">
          {tool.badge ? <span className={cn(tag, "bg-[#fff5e1]")}>{tool.badge}</span> : null}
          <span className={cn(tag, "bg-[#e7f0ff]")}>Free</span>
        </span>
      </div>

      <h3 className="font-heading mt-4 text-[18px] leading-[22px] font-semibold text-ink-black">{tool.title}</h3>
      <p className="mt-3 text-[15px] leading-6 text-[#555]">{tool.shortDescription}</p>

      <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[18px] leading-[27px] text-brand italic">
        Open Tool
        <span aria-hidden className="not-italic transition-transform group-hover:translate-x-1">→</span>
      </span>
    </Link>
  );
}
