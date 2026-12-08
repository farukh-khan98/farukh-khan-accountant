import type { CSSProperties } from "react";
import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import ScaledCanvas from "@/components/common/ScaledCanvas";
import SectionHeading from "@/components/common/SectionHeading";
import type { ExperienceData } from "@/types/home";
import CareerLines from "./CareerLines";
import { AccountantCard, EducationCard, HeadOfFinanceCard } from "./ExperienceCards";
import { reveal } from "@/components/common/helper";

/**
 * Figma: "Hero" 1440x840 (#f5f5f5). xl+: pixel-placed career chart scaled to width.
 * Below xl: heading + vertical timeline.
 */
export default function ExperienceSection({ data }: { data: ExperienceData }) {
  const cards = [
    <EducationCard key="edu" card={data.education} />,
    <AccountantCard key="acc" card={data.accountant} />,
    <HeadOfFinanceCard key="head" card={data.headOfFinance} />,
  ];
  const periods = [data.education.period, data.accountant.period, data.headOfFinance.period];

  return (
    <section id="experience" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24 overflow-hidden bg-canvas">
      {/* Desktop canvas */}
      <ScaledCanvas width={1440} height={840} className="hidden xl:block">
        {/* the chart wipes in from the left, which draws its lines; the outer box is what the scroll watcher sees */}
        <div className="pointer-events-none absolute top-[-70px] left-[337px]" style={{ width: data.chartImage.width }}>
          <div {...reveal("draw")} className="relative">
            <CmsImage image={data.chartImage} eager className="block w-full max-w-none" />
            <CareerLines />
          </div>
        </div>
        <div className="absolute top-[98px] left-[98px] flex w-[478px] flex-col gap-3.5">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
        </div>
        <div {...reveal("card", 500)} className="absolute top-[435px] left-[456px]">{cards[0]}</div>
        <div {...reveal("card", 950)} className="absolute top-[527px] left-[803px]">{cards[1]}</div>
        <div {...reveal("card", 1400)} className="absolute top-[102px] left-[998px]">{cards[2]}</div>
      </ScaledCanvas>

      {/* Mobile / tablet timeline: vertical on phones, horizontal 3-column from md */}
      <Container className="py-14 md:py-20 xl:hidden">
        <div className="mx-auto max-w-[640px] text-center md:mx-0 md:text-left">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead mt-4">{data.description}</p>
        </div>
        <ol className="career-timeline relative mt-10 flex max-w-[480px] flex-col gap-8 border-l-2 border-brand pl-6 md:mt-14 md:grid md:max-w-none md:grid-cols-3 md:items-start md:gap-6 md:border-t-2 md:border-l-0 md:pt-8 md:pl-0">
          {cards.map((card, i) => (
            <li key={periods[i]} {...reveal("card", i * 140)} className="relative min-w-0">
              <span style={{ "--d": `${i * 1.2}s` } as CSSProperties} className="career-stop absolute top-1.5 -left-[33px] size-3.5 rounded-[3px] border-2 border-white bg-brand shadow-[0_0_0_2px_rgb(18_86_255/0.2)] md:-top-[39px] md:left-0" />
              <p className="mb-2 text-[17px] leading-[26px] text-muted">{periods[i]}</p>
              {card}
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
