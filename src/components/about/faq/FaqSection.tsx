import Link from "next/link";
import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import type { FaqData } from "@/types/about";
import FaqList from "./FaqList";
import { reveal } from "@/components/common/helper";

/** Figma: heading + "Still curious?" pill on the left (476w), accordion cards on the right (667w), 96px apart. */
export default function FaqSection({ data }: { data: FaqData }) {
  return (
    <section id="faq" className="defer-render relative mt-[var(--section-gap)] -mb-16 scroll-mt-24 pb-16">
      <Container>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,476fr)_minmax(0,667fr)] lg:gap-x-[clamp(2rem,6.67vw,6rem)]">
          <div className="flex flex-col items-center gap-[34px] text-center lg:items-start lg:text-left">
            <SectionHeading heading={data.heading} breakAfterLead />
            <p {...reveal("card", 250)} className="flex items-center gap-3.5 rounded-full border border-white bg-white/75 py-2.5 pr-[22px] pl-2.5 shadow-[0_12px_28px_rgb(23_70_159/0.28)] backdrop-blur-sm">
              <span className="relative size-[52px] shrink-0 overflow-hidden rounded-full bg-[#17469f]">
                <CmsImage image={data.badge.avatar} className="size-full object-cover object-top" sizes="52px" />
              </span>
              <span className="text-[16px] leading-[19px] font-semibold text-[#111]">
                {data.badge.text}{" "}
                <Link href={data.badge.href} prefetch={false} className="text-[15px] font-medium text-brand italic">
                  {data.badge.linkLabel}
                </Link>
              </span>
            </p>
          </div>
          <FaqList items={data.items} />
        </div>
      </Container>
    </section>
  );
}
