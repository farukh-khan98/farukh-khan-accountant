import CmsImage from "./CmsImage";
import Button from "./Button";
import SectionHeading from "./SectionHeading";
import type { AccentHeading, Cta, Media } from "@/types/common";
import { withWhatsAppMessage } from "@/lib/whatsapp";
import { reveal } from "./helper";

export interface CtaBandData {
  ringLeft: Media;
  ringRight: Media;
  heading: AccentHeading;
  description: string;
  primary: Cta;
  secondary: Cta;
  /** Icon shown inside the secondary (WhatsApp) button */
  secondaryIcon: Media;
}

/** Full-width blue call-to-action band (Figma: "Let's Build Financial Clarity Together."). Shared across pages. */
export default function CtaBand({ data }: { data: CtaBandData }) {
  // "Book a Call" pointing at the contact page lands on its form (and scrolls up to it when already there)
  const primaryHref = data.primary.href === "/contact" ? "/contact#contact-form" : data.primary.href;
  return (
    <section className="print-hide relative overflow-hidden bg-[linear-gradient(180deg,#1256ff_0%,#0088ff_100%)] py-14 text-center text-white lg:py-[56px]">
      <CmsImage image={data.ringLeft} parallax={0.12} className="pointer-events-none absolute -left-20 top-1/2 hidden -translate-y-1/2 sm:block lg:-left-[105px]" />
      <CmsImage image={data.ringRight} parallax={0.16} className="pointer-events-none absolute -right-24 top-6 hidden sm:block lg:-right-[130px]" />
      <div className="container-x relative">
        <div className="mx-auto max-w-[923px]">
          <SectionHeading heading={data.heading} className="!text-white" />
          <p {...reveal("up", 250)} className="mx-auto mt-3.5 max-w-[923px] text-[17px] leading-[27px] text-white lg:text-[18px]">
            {data.description}
          </p>
        </div>
        <div {...reveal("up", 150)} className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Button href={primaryHref} variant="white" size="md">
            {data.primary.label}
          </Button>
          <Button href={withWhatsAppMessage(data.secondary.href)} variant="outline" size="md" icon={<CmsImage image={{ ...data.secondaryIcon, alt: "" }} className="h-[27px] w-[26px] object-contain" />}>
            {data.secondary.label}
          </Button>
        </div>
      </div>
    </section>
  );
}
