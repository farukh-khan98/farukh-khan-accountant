import { SparkleIcon } from "@/components/common/Icons";
import { after } from "@/components/common/helper";
import type { HeroData } from "@/types/home";

const glass = "glass-card";
const floatA = "float-slow";
const floatB = "float-slower";

/**
 * Two floating glass cards over the portrait.
 * md+: absolutely positioned like Figma, text scales with the card width (container units).
 * <md: stacked under the portrait at readable sizes.
 */
export default function HeroGlassCards({ survey, chat }: Pick<HeroData, "survey" | "chat">) {
  return (
    <div className="grid gap-4 max-md:order-3 max-md:mx-auto max-md:w-full max-md:max-w-[587px] md:block md:[container-type:inline-size]">
      {/* Survey — Figma 314x170 @ (-40, 360) of the 587x649 card */}
      <div
        style={after(800)}
        className={`intro intro-pop ${glass} ${floatA} rounded-[18px] p-3 md:absolute md:left-[-6.8%] md:top-[55.5%] md:w-[53.5%] md:rounded-[3.05cqw] md:p-[1.86cqw]`}
      >
        <p className="text-center text-[15.45px] leading-[23px] text-white md:text-[2.63cqw] md:leading-[3.95cqw]">{survey.title}</p>
        <ul className="mt-3 flex flex-col gap-1.5 rounded-[11px] bg-[#f4f4f4]/80 p-2.5 md:mt-[1.86cqw] md:gap-[0.93cqw] md:rounded-[1.86cqw] md:p-[1.55cqw]">
          {survey.rows.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3 md:gap-[3.87cqw]">
              <span className="w-[119px] shrink-0 text-[13.63px] leading-5 font-medium text-[#111]/80 md:w-[22.5cqw] md:text-[2.32cqw] md:leading-[3.47cqw]">
                {r.label}
              </span>
              <span className="h-[17px] flex-1 rounded-full bg-white p-[2px] shadow-inner md:h-[2.9cqw] md:max-w-[22cqw] md:p-[0.31cqw]">
                <span
                  className="block h-full rounded-full bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.28)_0_2px,transparent_2px_5px)]"
                  style={{ width: `${r.percent}%`, backgroundColor: r.color }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Chat — Figma 316x153 @ (312, 493) */}
      <div
        style={after(1000)}
        className={`intro intro-pop ${glass} ${floatB} rounded-[18px] p-2.5 md:absolute md:left-[53.1%] md:top-[76%] md:w-[53.8%] md:rounded-[2.9cqw] md:p-[1.55cqw]`}
      >
        <p className="flex items-center gap-2 text-[15px] leading-6 text-white md:gap-[1.55cqw] md:text-[2.63cqw] md:leading-[3.95cqw]">
          <SparkleIcon className="h-5 w-auto md:h-[4cqw]" />
          {chat.title}
        </p>
        <p className="mt-2 rounded-[10px] bg-white p-2.5 text-[14px] leading-[21px] text-[#111]/80 shadow-sm md:mt-[1.4cqw] md:rounded-[1.7cqw] md:p-[1.55cqw] md:text-[2.39cqw] md:leading-[3.58cqw]">
          {chat.message}
        </p>
      </div>
    </div>
  );
}
