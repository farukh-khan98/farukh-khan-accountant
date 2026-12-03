import Link from "next/link";
import { ReadMoreArrowIcon } from "@/components/common/Icons";
import { cn, reveal } from "@/components/common/helper";
import type { ToolDoc } from "@/types/tools";
import ToolIcon from "../ToolIcon";

interface ToolCardProps {
  tool: ToolDoc;
  index?: number;
  className?: string;
}

export default function ToolCard({ tool, index = 0, className }: ToolCardProps) {
  return (
    <Link
      href={`/tools/${tool.slug}`}
      prefetch={false}
      {...reveal("card", index * 90)}
      className={cn(
        "group flex h-full flex-col justify-between rounded-2xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_16.1px_rgb(0_0_0/0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[0_20px_34px_-16px_rgb(18_86_255/0.2)] sm:p-6",
        className,
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#e7eeff] text-brand transition-colors group-hover:bg-brand group-hover:text-white">
            <ToolIcon icon={tool.icon} />
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {tool.badge ? (
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase",
                  tool.badge.toLowerCase() === "beta"
                    ? "bg-[#fef3c7] text-[#92400e]"
                    : "bg-[#e7eeff] text-brand",
                )}
              >
                {tool.badge}
              </span>
            ) : null}
            <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-muted">Free</span>
          </div>
        </div>

        <h3 className="text-h4 mt-4 text-ink transition-colors group-hover:text-brand">{tool.title}</h3>
        <p className="mt-2 text-[15px] leading-[22px] text-body">{tool.shortDescription}</p>
      </div>

      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-sky-text group-hover:text-brand">
        <span>Open tool</span>
        <ReadMoreArrowIcon className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
