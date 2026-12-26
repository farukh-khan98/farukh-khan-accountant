import Image from "next/image";
import { reveal } from "@/components/common/helper";
import type { LogoStripData } from "@/types/home";

/** Enough slides that one group outruns even a 4K-wide screen. */
const MIN_SLIDES = 12;
const SECONDS_PER_SLIDE = 8;

/**
 * Figma: "Frame 11" — client logos, ~46px tall on white. Slides continuously on every screen size
 * (pauses on hover, and for people who prefer reduced motion).
 * Two identical groups; the track moves by exactly one group width for a seamless loop. A short logo list is repeated
 * inside each group so one group is always wider than the screen and no gap shows; repeats are hidden from screen readers.
 */
export default function LogoStrip({ data }: { data: LogoStripData }) {
  if (!data.logos.length) return null;
  const copies = Math.ceil(MIN_SLIDES / data.logos.length);
  const slides = Array.from({ length: copies }, () => data.logos).flat();
  const group = (hidden?: boolean) => (
    <ul
      aria-hidden={hidden}
      className="flex shrink-0 items-center gap-[clamp(3rem,6.3vw,5.7rem)] pr-[clamp(3rem,6.3vw,5.7rem)]"
    >
      {slides.map((l, i) => (
        <li key={`${l.src}-${i}`} aria-hidden={i >= data.logos.length || undefined} className="shrink-0">
          <Image
            src={l.src}
            alt={hidden || i >= data.logos.length ? "" : l.alt}
            width={l.width}
            height={l.height}
            style={{ width: "auto" }}
            className="h-9 max-w-none object-contain grayscale sm:h-10 lg:h-[46px]"
          />
        </li>
      ))}
    </ul>
  );

  return (
    <section
      aria-label="Trusted by"
      {...reveal("fade")}
      className="group overflow-hidden bg-white py-1 [mask-image:linear-gradient(to_right,transparent_0,#000_clamp(3rem,12%,11rem),#000_calc(100%-clamp(3rem,12%,11rem)),transparent_100%)]"
    >
      <div
        style={{ animationDuration: `${slides.length * SECONDS_PER_SLIDE}s` }}
        className="flex w-max animate-[fk-marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none"
      >
        {group()}
        {group(true)}
      </div>
    </section>
  );
}
