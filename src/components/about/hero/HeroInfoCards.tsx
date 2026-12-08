import type { CSSProperties } from "react";
import { BriefcaseIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import type { AboutHeroData } from "@/types/about";

/** Frosted white card (Figma: 94% white, 6px pale ring, soft blue-black shadow, 20px backdrop blur). */
const card =
  "rounded-[18px] bg-white/[.94] px-[18px] py-4 ring-[6px] ring-[#e8ebf3] shadow-[0_24px_50px_rgb(3_8_30/0.11)] backdrop-blur-[20px] " +
  "lg:rounded-[1.45cqw] lg:px-[1.45cqw] lg:py-[1.29cqw] lg:ring-[0.48cqw] lg:shadow-[0_1.94cqw_4.03cqw_rgb(3_8_30/0.11)]";

const label =
  "block text-[10.5px] leading-[13px] font-medium text-[#4d4d4d] uppercase lg:text-[0.85cqw] lg:leading-[1.05cqw]";
const small = "block text-[13px] leading-[21px] text-[#555] lg:text-[1.05cqw] lg:leading-[1.69cqw]";

/** "8+ Years" card. Figma 191x97. */
export function ExperienceCard({ data, className, style }: { data: AboutHeroData["experience"]; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn(card, className)} style={style}>
      <span className={label}>{data.label}</span>
      <strong className="font-heading-bold block text-[34px] leading-[34px] text-brand lg:text-[2.74cqw] lg:leading-[2.74cqw]">
        {data.value}
      </strong>
      <span className={small}>{data.text}</span>
    </div>
  );
}

/** "Currently: Head of Finance" card. Figma 318x87 with a 42px blue icon tile. */
export function CurrentCard({ data, className, style }: { data: AboutHeroData["current"]; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn(card, "flex items-center gap-3 text-left lg:gap-[0.97cqw]", className)} style={style}>
      <span
        aria-hidden
        className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-[linear-gradient(180deg,#1256ff,#0088ff)] text-white shadow-[0_8px_18px_rgb(31_79_255/0.35)] lg:size-[3.39cqw] lg:rounded-[0.97cqw] lg:shadow-[0_0.65cqw_1.45cqw_rgb(31_79_255/0.35)]"
      >
        <BriefcaseIcon className="size-5 lg:size-[1.61cqw]" />
      </span>
      <div className="min-w-0">
        <span className={label}>{data.label}</span>
        <strong className="font-heading-bold block text-[16px] leading-5 text-[#111] lg:text-[1.29cqw] lg:leading-[1.61cqw]">
          {data.title}
        </strong>
        <span className={cn(small, "whitespace-nowrap")}>{data.text}</span>
      </div>
    </div>
  );
}
