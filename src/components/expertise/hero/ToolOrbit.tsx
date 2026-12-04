import type { CSSProperties } from "react";
import CmsImage from "@/components/common/CmsImage";
import type { ToolLogo } from "@/types/expertise";

/** How many logo slots go around the whole circle; the logo list repeats to fill them. */
const SLOTS = 24;

function Logo({ logo, size }: { logo: ToolLogo; size: string }) {
  return (
    <span
      className="relative grid place-items-center rounded-full border border-white bg-white shadow-[0_3px_6px_rgb(48_89_90/0.10),0_10px_10px_rgb(48_89_90/0.09),0_23px_14px_rgb(48_89_90/0.05)]"
      style={{ width: size, height: size }}
    >
      <CmsImage image={logo.image} sizes="120px" className="h-auto max-h-[68%] w-auto max-w-[68%] object-contain" />
    </span>
  );
}

/**
 * Big arc of tool logos (Figma: logos sit on a circle of radius 745 centred at (712, -20) of the 1440 hero, 73px each).
 * The whole ring turns very slowly, so logos glide along the arc and pass behind the "Used tools" card; each logo is
 * counter-rotated so it always stays upright. Everything is sized in container units (1cqw = 14.4px at 1440).
 * Pure CSS; with reduced motion the ring simply rests in place. Desktop only: phones get the marquee below.
 */
export default function ToolOrbit({ logos }: { logos: ToolLogo[] }) {
  if (!logos.length) return null;
  const step = 360 / SLOTS;
  return (
    <div aria-hidden={false} className="pointer-events-none absolute top-[-1.39cqw] left-[49.44cqw] hidden size-0 animate-[fk-orbit_160s_linear_infinite] motion-reduce:animate-none lg:block">
      <ul>
        {Array.from({ length: SLOTS }, (_, i) => {
          const logo = logos[i % logos.length];
          const angle = i * step + step / 2;
          return (
            <li
              key={i}
              // only the first copy of each logo is exposed to assistive tech; the repeats are decoration
              aria-hidden={i >= logos.length}
              className="absolute top-0 left-0"
              style={{ transform: `rotate(${angle}deg) translateX(51.74cqw)` } as CSSProperties}
            >
              <span
                className="absolute top-0 left-0 block -translate-x-1/2 -translate-y-1/2 animate-[fk-orbit-keep_160s_linear_infinite] motion-reduce:animate-none"
                style={{ "--a": `${angle}deg` } as CSSProperties}
              >
                <Logo logo={logo} size="5.07cqw" />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Below lg the arc does not fit, so the same logos slide past in a row (same motion as the homepage logo strip).
 * The row is repeated four times and slides by exactly half of it, so even on a wide tablet the strip is always
 * longer than the screen and never runs out on the right. The bottom padding gives the logos' soft shadows room, so
 * they are not cut off by the strip's edge.
 */
export function ToolMarquee({ logos }: { logos: ToolLogo[] }) {
  if (!logos.length) return null;
  const group = (n: number) => (
    <ul key={n} aria-hidden={n > 0} className="flex shrink-0 items-center gap-5 pr-5">
      {logos.map((logo, i) => (
        <li key={`${logo.image.src}-${i}`} className="shrink-0">
          <Logo logo={n > 0 ? { image: { ...logo.image, alt: "" } } : logo} size="64px" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="group -mx-5 -mb-8 w-[calc(100%+2.5rem)] max-w-none overflow-hidden pt-3 pb-12 [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)] lg:hidden">
      <div className="flex w-max animate-[fk-marquee_48s_linear_infinite] motion-reduce:animate-none">{[0, 1, 2, 3].map(group)}</div>
    </div>
  );
}
