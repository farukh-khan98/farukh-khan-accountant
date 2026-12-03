import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import type { TrustData } from "@/types/about";
import InnovaftCard from "./InnovaftCard";
import { reveal } from "@/components/common/helper";

/**
 * Figma: "Frame 2147241277" centered heading (727w) over four 310x100 value columns split by hairlines,
 * then the Innovaft envelope card 120px below.
 */
export default function TrustSection({ data }: { data: TrustData }) {
  return (
    <section id="trust" className="defer-render relative mt-[var(--section-gap)] -mb-20 scroll-mt-24 overflow-x-clip pb-20">
      <Container>
        <div className="mx-auto flex max-w-[727px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={data.heading} breakAfterLead />
          <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
        </div>

        <ul className="mt-10 grid gap-10 sm:grid-cols-2 lg:mt-[78px] lg:grid-cols-4 lg:gap-0">
          {data.values.map((v, i) => (
            <li key={v.title} {...reveal("up", i * 120)} className="flex flex-col items-center gap-3 px-6 text-center lg:border-l lg:border-[#e6e6e6] lg:px-[13.2%] lg:first:border-l-0">
              <h3 className="font-heading text-[24px] leading-6 font-semibold text-ink-black">{v.title}</h3>
              <p className="text-[18px] leading-[1.5] text-ink-black/80 lg:text-[clamp(1rem,1.39vw,1.25rem)]">{v.text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-[var(--section-gap)]">
          <InnovaftCard data={data.learn} />
        </div>
      </Container>
    </section>
  );
}
