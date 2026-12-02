import CmsImage from "@/components/common/CmsImage";
import { cn } from "@/components/common/helper";
import type { ToolGroup } from "@/types/home";

/**
 * 508x318 gradient card. Chip positions come from Figma as % of the card; chip size scales with
 * the card via container units so the arrangement stays identical at any width.
 */
export default function ToolCard({ group }: { group: ToolGroup }) {
  const glass = group.tone === "glass";
  return (
    <article
      className={cn(
        "relative aspect-[508/318] w-full overflow-hidden rounded-2xl border border-[#e6e6e6] shadow-[0_18px_30px_-10px_rgb(21_54_137/0.35)] [container-type:inline-size]",
        glass
          ? "bg-[linear-gradient(0deg,#153689_0%,#0088ff_100%)]"
          : "bg-[linear-gradient(180deg,#153689_0%,#1256ff_100%)]",
      )}
    >
      <CmsImage image={group.background} sizes="508px" className="pointer-events-none absolute inset-0 size-full object-cover opacity-70" />
      <h3 className="font-heading absolute inset-x-0 top-[7.5%] text-center text-[clamp(18px,5.1cqw,26px)] leading-[1.1] font-semibold text-white">
        {group.title}
      </h3>
      <ul className="absolute inset-0 text-[3.543cqw]">
        {group.chips.map((c) => (
          <li
            key={c.label}
            className={cn(
              "font-heading absolute rounded-[0.44em] px-[1.72em] py-[0.55em] text-[1em] leading-[1.11] whitespace-nowrap",
              glass
                ? "border border-white/20 bg-white/[0.18] text-white shadow-[0_0.4em_1em_rgb(0_0_0/0.15)] backdrop-blur-[2px]"
                : "bg-white text-ink-black shadow-[0_0.4em_1em_rgb(0_0_0/0.18)]",
            )}
            style={{ left: `${c.x}%`, top: `${c.y}%`, transform: `translate(-50%,-50%) rotate(${c.rotate}deg)` }}
          >
            {c.label}
          </li>
        ))}
      </ul>
    </article>
  );
}
