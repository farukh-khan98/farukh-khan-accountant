import Button from "@/components/common/Button";
import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { after } from "@/components/common/helper";
import type { Media } from "@/types/common";
import type { ThankYouData } from "@/types/contact";
import Sparkles from "./Sparkles";

/** Figma "Thank you" (1440x840): light rays on grey, sparkles, 80px heading, 20px message and one button, all centred. */
export default function ThankYou({ data, bgImage }: { data: ThankYouData; bgImage: Media }) {
  return (
    <section className="relative overflow-hidden bg-canvas">
      <CmsImage image={bgImage} sizes="min(78vw, 1125px)" className="pointer-events-none absolute top-0 left-0 w-[78%] max-w-[1125px]" />
      <div className="container-x relative">
        <div className="flex min-h-[640px] flex-col items-center justify-center pt-[104px] pb-16 text-center lg:min-h-[840px] lg:justify-start lg:pt-[196px] lg:pb-[150px]">
          <Sparkles />
          <SectionHeading
            heading={data.heading}
            as="h1"
            size="h1"
            breakAfterLead
            className="mt-3 !text-[clamp(2.75rem,5.56vw,5rem)] !leading-[1.1] !text-black"
          />
          <p style={after(450)} className="intro mt-6 max-w-[730px] text-[17px] leading-[1.5] text-[#555] lg:text-[20px]">
            {data.description}
          </p>
          <div style={after(600)} className="intro mt-8">
            <Button href="/" arrow>
              {data.buttonLabel}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
