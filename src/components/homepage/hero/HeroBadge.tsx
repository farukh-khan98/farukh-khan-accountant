import { CursorIcon } from "@/components/common/Icons";

/**
 * "Cursor + name tag" over the portrait. Figma: cursor @ (368, 304), tag 162x43 @ (401, 336)
 * of the 587x649 card. Sizes use container units so it scales with the card.
 */
export default function HeroBadge({ name }: { name: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 [container-type:inline-size]" aria-hidden={false}>
      <CursorIcon className="absolute top-[69.7%] left-[62.6%] md:top-[46.8%] w-[5.45cqw] drop-shadow-sm" />
      <span className="absolute top-[77%] left-[68.3%] md:top-[51.8%] rounded-full border-2 border-white bg-white px-[3.4cqw] py-[1.36cqw] text-[3.75cqw] leading-[1.21] font-medium whitespace-nowrap text-ink-black shadow-[0_0.8cqw_2cqw_rgb(0_0_0/0.18)]">
        {name}
      </span>
    </div>
  );
}
