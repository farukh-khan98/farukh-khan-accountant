import Button from "@/components/common/Button";
import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { after } from "@/components/common/helper";
import type { ExpertiseHeroData } from "@/types/expertise";
import ToolOrbit, { ToolMarquee } from "./ToolOrbit";
import UsedToolsCard from "./UsedToolsCard";

/**
 * Figma: "hero option 1 animation" 1440x906. A pale-blue circle (r 751) with the tool logos gliding along its edge,
 * centred heading, button, and the "Used tools" notepad at the bottom. From lg up the decoration is sized in container
 * units so it scales as one picture; below lg it becomes a centered column with a logo marquee.
 */
export default function ExpertiseHero({ data }: { data: ExpertiseHeroData }) {
  return (
    <section id="top" className="relative overflow-hidden bg-[#f6f6f6]">
      {/* faint leaf shadow */}
      <CmsImage image={data.texture} priority className="pointer-events-none absolute inset-0 size-full object-cover opacity-[.16] blur-[18px]" sizes="100vw" />
      <div className="relative [container-type:inline-size]">
        {/* the big pale circle (phones get a soft glow instead) */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_80%_100%_at_50%_0%,#e9eefc,transparent_72%)] lg:inset-x-auto lg:top-[-53.5cqw] lg:left-[-2.7cqw] lg:h-[104.3cqw] lg:w-[104.3cqw] lg:rounded-full lg:border lg:border-[#b2dbe1] lg:bg-[#e9eefc] lg:[background-image:none]"
        />
        <ToolOrbit logos={data.logos} />

        <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col items-center px-5 pt-[104px] pb-12 text-center lg:pt-[13.5cqw] lg:pb-[5.6cqw]">
          <SectionHeading heading={data.heading} as="h1" size="h1" className="max-w-[806px]" />
          <p className="intro text-lead-lg mt-5 max-w-[806px]" style={after(450)}>{data.description}</p>
          <div className="intro mt-8 lg:mt-[2.8cqw]" style={after(600)}>
            <Button href={data.cta.href} arrow>
              {data.cta.label}
            </Button>
          </div>
          <ToolMarquee logos={data.logos} />
          <div className="intro mt-8 w-full lg:mt-[6.8cqw]" style={after(750)}>
            <UsedToolsCard title={data.usedTools.title} chips={data.usedTools.chips} />
          </div>
        </div>
      </div>
    </section>
  );
}
