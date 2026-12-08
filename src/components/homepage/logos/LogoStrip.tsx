import Image from "next/image";
import { reveal } from "@/components/common/helper";
import type { LogoStripData } from "@/types/home";

/**
 * Figma: "Frame 11" — client logos, ~46px tall on white. Slides continuously on every screen size
 * (pauses on hover, and for people who prefer reduced motion).
 * Two identical groups; the track moves by exactly one group width for a seamless loop.
 */
export default function LogoStrip({ data }: { data: LogoStripData }) {
  const group = (hidden?: boolean) => (
    <ul
      aria-hidden={hidden}
      className="flex shrink-0 items-center gap-[clamp(3rem,6.3vw,5.7rem)] pr-[clamp(3rem,6.3vw,5.7rem)]"
    >
      {data.logos.map((l, i) => (
        <li key={`${l.src}-${i}`} className="shrink-0">
          <Image
            src={l.src}
            alt={hidden ? "" : l.alt}
            width={l.width}
            height={l.height}
            style={{ width: "auto" }}
            className="h-9 max-w-none object-contain sm:h-10 lg:h-[46px]"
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
      <div className="flex w-max animate-[fk-marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {group()}
        {group(true)}
      </div>
    </section>
  );
}
