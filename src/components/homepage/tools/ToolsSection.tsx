import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import type { ToolsData } from "@/types/home";
import ToolCard from "./ToolCard";
import { reveal } from "@/components/common/helper";

/** Figma: 1440x571 — centered H2, two 508x318 cards (24px gap), big pale rings behind. */
export default function ToolsSection({ data }: { data: ToolsData }) {
  return (
    <section id="tools" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24 overflow-hidden pb-6 lg:pb-[154px]">
      <CmsImage
        image={data.ringImage}
        parallax={0.1}
        className="pointer-events-none absolute top-[-101px] left-[calc(50%-355px)] hidden w-[672px] max-w-none lg:block"
      />
      <Container className="relative">
        <SectionHeading heading={data.heading} className="mx-auto max-w-[923px] text-center" />
        <div className="mx-auto mt-10 grid max-w-[508px] gap-6 lg:mt-[40px] lg:max-w-[1040px] lg:grid-cols-2">
          {data.groups.map((g, i) => (
            <div key={g.title} {...reveal("card", i * 150)}>
              <ToolCard group={g} />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
