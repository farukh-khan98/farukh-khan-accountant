import Button from "@/components/common/Button";
import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { after } from "@/components/common/helper";
import type { InsightsPageData } from "@/types/insights";

/** Figma: 1440x622 hero on a faint texture. 68px heading (806 wide), 20px intro, one button. */
export default function InsightsHero({ data }: { data: InsightsPageData["hero"] }) {
  return (
    <section id="top" className="relative overflow-hidden bg-white">
      <CmsImage image={data.texture} priority className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-[.3]" sizes="100vw" />
      {/* fades into the white page below */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-b from-transparent to-white" />
      <div className="container-x relative">
        <div className="mx-auto flex max-w-[806px] flex-col items-center pt-[120px] pb-20 text-center lg:pt-[177px] lg:pb-[116px]">
          <SectionHeading heading={data.heading} as="h1" size="h1" intro breakAfterLead />
          <p style={after(450)} className="intro text-lead-lg mt-5 max-w-[800px] text-ink-black">
            {data.description}
          </p>
          <div style={after(600)} className="intro mt-8 lg:mt-[32px]">
            <Button href={data.cta.href} arrow>
              {data.cta.label}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
