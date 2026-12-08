import { after } from "@/components/common/helper";
import type { Stat } from "@/types/home";

/**
 * Four stats separated by hairlines. Values: Britti Semibold Italic 24/24 #153689; labels Inter 13/14.
 * Markup is a valid description list (<dl> > <div> > <dt> + <dd>); the hairline is the group's left border.
 */
export default function HeroStats({ stats }: { stats: Stat[] }) {
  return (
    <dl className="mt-10 grid grid-cols-2 justify-items-center gap-x-6 gap-y-6 sm:flex sm:justify-center sm:gap-[25px] lg:mt-[41px] lg:grid lg:justify-items-start lg:gap-x-8 xl:flex xl:justify-start xl:gap-[25px]">
      {stats.map((s, i) => (
        <div
          key={s.label}
          style={after(750 + i * 100)}
          className={`intro py-[7px] sm:min-w-[73px] ${i > 0 ? "sm:border-l sm:border-black/25 sm:pl-[25px] lg:border-l-0 lg:pl-0 xl:border-l xl:pl-[25px]" : ""}`}
        >
          <dt className="font-heading whitespace-nowrap text-[24px] leading-6 font-semibold text-navy italic">{s.value}</dt>
          <dd className="mt-[7.5px] max-w-[117px] text-[12.71px] leading-[14px] text-ink-black">{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}
