import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import type { StoryData } from "@/types/about";
import { reveal } from "@/components/common/helper";

/** Figma: "Frame 2147241225" 1440x580: heading, quote + body (674w, 137px in), tilted photo card on the right. */
export default function StorySection({ data }: { data: StoryData }) {
  return (
    <section id="story" className="relative mt-[var(--section-gap)] scroll-mt-24 overflow-x-clip">
      <Container>
        <SectionHeading heading={data.heading} className="max-w-[787px] text-center lg:text-left" />

        <div className="mt-8 grid items-start gap-12 lg:mt-[50px] lg:grid-cols-[minmax(0,674px)_minmax(0,1fr)] lg:gap-x-8 lg:pl-[min(9.5vw,137px)]">
          <div className="relative flex flex-col gap-[22px] text-center lg:text-left">
            <div {...reveal("up", 100)} className="relative">
              <blockquote className="max-w-[603px] border-brand text-[20px] leading-[1.5] font-semibold text-body italic sm:text-[24px] sm:leading-9 lg:border-l-[3px] lg:pl-[19px]">
                {data.quote}
              </blockquote>
              {/* "the why": hand-written note pointing at the quote (desktop only) */}
              <p className="font-script absolute top-[26px] left-[90.4%] hidden items-center gap-1.5 text-[22px] leading-[25px] text-[#1f4fff] lg:flex">
                <CmsImage image={data.whyArrow} className="w-[46px]" />
                <span className="whitespace-nowrap">{data.whyLabel}</span>
              </p>
            </div>
            <p {...reveal("up", 220)} className="text-lead">{data.body}</p>
            {/* "the how": note pointing at the paragraph (desktop only) */}
            <p className="font-script absolute top-[152px] -left-[150px] hidden items-center gap-1.5 text-[22px] leading-[25px] text-[#1f4fff] lg:flex">
              <span className="whitespace-nowrap">{data.howLabel}</span>
              <CmsImage image={data.howArrow} className="w-[46px]" />
            </p>

            <div {...reveal("up", 340)} className="mt-6 lg:mt-[34px]">
              <p className="font-signature text-[56px] leading-none text-[#1f4fff] lg:text-[64px]">{data.signature}</p>
              <p className="mt-0.5 text-[12px] leading-[14.5px] font-medium tracking-[0.08em] text-[#5a5e68] uppercase">{data.role}</p>
            </div>
          </div>

          {/* Photo card, tilted 8 degrees */}
          <div {...reveal("card", 150)} className="mx-auto w-[min(86%,350px)] rotate-[7.7deg] rounded-2xl border border-[#e6e6e6] bg-white p-[4.3%] shadow-[0_28px_29.7px_rgb(31_79_255/0.13)] lg:mt-[-15px] lg:mr-[7px] lg:ml-auto">
            <MediaImage image={data.photo} aspect="320 / 375" sizes="(min-width: 1024px) 320px, 80vw" className="rounded-2xl" />
          </div>
        </div>
      </Container>
    </section>
  );
}
