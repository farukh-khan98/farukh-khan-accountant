import CmsImage from "@/components/common/CmsImage";
import type { TickerData } from "@/types/about";

/**
 * Figma: "Frame 2147241220" 1440x91, blue gradient (#153689 to #0088ff), 42px Britti in white with a
 * 48px star between items (27px gaps). Slides continuously; pauses on hover and for reduced motion.
 */
export default function SkillsTicker({ data }: { data: TickerData }) {
  const group = (hidden?: boolean) => (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center gap-[clamp(1rem,1.9vw,1.6875rem)] pr-[clamp(1rem,1.9vw,1.6875rem)]">
      {data.items.map((item, i) => (
        <li key={`${item}-${i}`} className="flex shrink-0 items-center gap-[clamp(1rem,1.9vw,1.6875rem)]">
          <span className="font-heading text-[clamp(1.75rem,2.92vw,2.625rem)] leading-[1.1] whitespace-nowrap text-white">{item}</span>
          <CmsImage image={data.star} className="size-[clamp(1.75rem,3.33vw,3rem)]" />
        </li>
      ))}
    </ul>
  );

  return (
    <section
      aria-label="Tools and skills"
      className="group overflow-hidden bg-[linear-gradient(86deg,#153689,#0088ff)] py-[clamp(1.1rem,2.2vw,1.9rem)]"
    >
      <div className="flex w-max animate-[fk-marquee_32s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {group()}
        {group(true)}
      </div>
    </section>
  );
}
