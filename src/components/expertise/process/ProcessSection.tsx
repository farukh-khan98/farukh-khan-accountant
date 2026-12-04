import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { reveal } from "@/components/common/helper";
import type { ExpertiseProcessData } from "@/types/expertise";
import ProcessJourney from "./ProcessJourney";

/**
 * Figma: dark #153689 section, centered heading, a dashed wave that a solid line fills while an icon rides its tip
 * (see ProcessJourney), and four 292x332 step cards. The art is drawn at 1440 wide in an SVG, so it scales with the screen.
 */
export default function ProcessSection({ data }: { data: ExpertiseProcessData }) {
  return (
    <section id="process" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24 overflow-hidden bg-[#153689] py-14 text-white lg:py-[68px]">
      <CmsImage image={data.rays} sizes="100vw" className="pointer-events-none absolute top-0 left-0 w-full max-w-none opacity-[.22] mix-blend-soft-light select-none" />
      <div className="container-x relative">
        <div className="mx-auto flex max-w-[685px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={data.heading} className="!text-white" />
          <p {...reveal("up", 250)} className="text-[17px] leading-[27px] text-white/80 lg:text-[18px]">
            {data.description}
          </p>
        </div>
      </div>

      {/* wave art: edge to edge, 1440 x 290 design units */}
      <div className="relative mx-auto mt-8 w-full max-w-[1440px] lg:mt-[56px]">
        <ProcessJourney paper={data.paper} paperBadge={data.paperBadge} icons={data.icons} />
      </div>

      <div className="container-x relative">
        <ol className="mt-2 grid gap-4 sm:grid-cols-2 lg:mt-6 lg:grid-cols-4 lg:gap-6">
          {data.steps.map((s, i) => (
            <li
              key={s.label}
              {...reveal("card", i * 140)}
              className="step-card relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl border border-[#e6e6e6] bg-white p-5 shadow-[0_17px_23px_rgb(8_46_142/0.16)] lg:min-h-[332px] lg:p-[23px]"
            >
              <span className="font-heading relative text-[20px] leading-5 font-semibold text-brand uppercase">{s.label}</span>
              <div className="relative flex flex-col gap-3">
                <h3 className="font-heading text-[24px] leading-6 font-semibold text-ink-black">{s.title}</h3>
                <p className="text-[17px] leading-[1.5] text-ink-black/80 lg:text-[18px] lg:leading-[27px]">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
