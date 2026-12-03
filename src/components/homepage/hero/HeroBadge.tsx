import type { CSSProperties } from "react";
import { CursorIcon } from "@/components/common/Icons";

/**
 * "Cursor + name tag" over the portrait. Figma: cursor @ (368, 304), tag 162x43 @ (401, 336)
 * of the 587x649 card. Sizes use container units so it scales with the card.
 *
 * On load the cursor glides in, clicks (with a small ripple), the white tag pops open and the name is typed
 * into it. Pure CSS (see `.hero-*` in globals.css); with reduced motion it simply shows the finished tag.
 * The full name stays in the page as real text for screen readers and search engines.
 */
export default function HeroBadge({ name }: { name: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 [container-type:inline-size]" aria-hidden={false}>
      <div className="hero-cursor absolute top-[69.7%] left-[62.6%] w-[5.45cqw] md:top-[46.8%]">
        <span aria-hidden className="hero-click absolute top-[8%] left-[8%] size-[4.5cqw] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand" />
        <CursorIcon className="w-full drop-shadow-sm" />
      </div>
      <span
        className="hero-tag absolute top-[77%] left-[68.3%] rounded-full border-2 border-white bg-white px-[3.4cqw] py-[1.36cqw] text-[3.75cqw] leading-[1.21] font-medium whitespace-nowrap text-ink-black shadow-[0_0.8cqw_2cqw_rgb(0_0_0/0.18)] md:top-[51.8%]"
      >
        <span className="relative block">
          {/* the real text: it sets the tag's final width and is what assistive tech reads */}
          <span className="block opacity-0">{name}</span>
          {/* what people see: the same name, revealed letter by letter */}
          <span aria-hidden className="hero-type absolute inset-0 block" style={{ "--n": name.length } as CSSProperties}>
            {name}
          </span>
          {/* typing caret: rides along the reveal edge, then fades */}
          <span aria-hidden className="hero-caret absolute top-[8%] bottom-[8%] w-[0.3cqw] rounded-full bg-brand" style={{ "--n": name.length } as CSSProperties} />
        </span>
      </span>
    </div>
  );
}
