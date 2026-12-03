import Button from "@/components/common/Button";
import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { reveal } from "@/components/common/helper";
import type { LearnCardData } from "@/types/about";

/**
 * Figma: white card 680x566 sitting in a 760-wide "envelope": an inverted blue flap and a pale back panel
 * behind it, and a front panel with a V-shaped opening over its lower part. The envelope is sized in
 * container units (1cqw = 7.6px at full width) and anchored to the bottom of the card, so it follows the
 * card whatever height the text makes it.
 */
export default function InnovaftCard({ data }: { data: LearnCardData }) {
  return (
    <div className="mx-auto max-w-[760px] [container-type:inline-size]">
    <div className="relative pb-[16.45cqw]">
      {/* behind the card: the pale back panel, with the blue flap (an upside-down triangle) lying on its top edge.
          Only the corners beside the card show: a wedge about 18px tall at the card edge. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[39.47cqw] rounded-b-[2.9cqw] bg-[linear-gradient(180deg,#c9d6ff,#b4c6ff)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-[17.1cqw] h-[22.37cqw] bg-[linear-gradient(270deg,#1256ff,#0088ff)] [clip-path:polygon(0_0,100%_0,50%_100%)]" />

      <div {...reveal("rise", 150)} className="relative mx-[5.26cqw] flex flex-col items-center gap-6 rounded-[18px] border border-[#b9c3dc] bg-white px-6 pt-10 pb-12 text-center shadow-[0_-18px_58px_rgb(16_60_172/0.11)] sm:gap-8 sm:px-[7%] sm:pt-[52px] sm:pb-[70px]">
        <CmsImage image={data.logo} className="h-auto w-[min(62%,280px)]" sizes="280px" />
        <div className="flex flex-col items-center gap-4">
          <p className="text-[12px] leading-3 font-semibold text-[#1f4fff]">{data.eyebrow}</p>
          <div className="flex flex-col items-center gap-5">
            <SectionHeading
              heading={data.heading}
              breakAfterLead
              className="!font-body !text-[clamp(2rem,7.1cqw,3.375rem)] !font-semibold !tracking-[-0.017em]"
            />
            <p className="max-w-[546px] text-[16px] leading-6 text-body sm:text-[18px] sm:leading-[27px]">{data.text}</p>
          </div>
        </div>
        <Button href={data.cta.href} arrow>
          {data.cta.label}
        </Button>
      </div>

      {/* in front of the card: the envelope's lower panel with its V opening */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[31.58cqw] [filter:drop-shadow(0_3.9cqw_3.9cqw_rgb(31_79_255/0.2))]">
        <div className="size-full rounded-b-[2.9cqw] bg-[linear-gradient(160deg,#e2e9ff,#cbd8ff)] [clip-path:polygon(0_0,50%_46%,100%_0,100%_100%,0_100%)]" />
      </div>
      <a
        href={data.link.href}
        className="absolute bottom-[4.4cqw] left-1/2 -translate-x-1/2 text-[clamp(0.8rem,2.18cqw,1.03rem)] leading-[1.06] font-semibold whitespace-nowrap text-[#1f4fff] underline underline-offset-2"
      >
        {data.link.label}
      </a>
    </div>
    </div>
  );
}
