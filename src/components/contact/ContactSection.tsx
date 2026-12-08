import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import { EmailIcon, LinkedinIcon, LocationIcon } from "@/components/common/Icons";
import SectionHeading from "@/components/common/SectionHeading";
import type { ContactData, ContactDetail } from "@/types/home";
import ContactForm from "./ContactForm";
import { after, cn, reveal } from "@/components/common/helper";

const icons = { email: EmailIcon, linkedin: LinkedinIcon, location: LocationIcon } as const;

function DetailRow({ item, last, order }: { item: ContactDetail; last: boolean; order: number }) {
  const Icon = icons[item.type];
  const value = (
    <span className="font-heading text-[20px] leading-5 font-semibold text-ink-black break-words">{item.value}</span>
  );
  return (
    <li style={after(550 + order * 120)} className={cn("intro", !last && "border-b border-black/10 pb-5")}>
      <div className="flex items-center gap-5">
        <Icon className="size-[50px] shrink-0" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-lead">{item.label}</span>
          {item.href ? <a href={item.href}>{value}</a> : value}
        </div>
      </div>
    </li>
  );
}

/**
 * Figma "Contact Us": 1440x841 hero on grey with light rays. Heading at y=160 and the form card at y=161, so the header
 * floats over the top. Copy + details left (478w), form card right (627x610), 137px gap.
 */
export default function ContactSection({ data }: { data: ContactData }) {
  return (
    <section id="top" className="relative overflow-clip bg-canvas pt-[104px] pb-14 lg:pt-[161px] lg:pb-[71px]">
      <CmsImage
        image={data.bgImage}
        sizes="min(78vw, 1125px)"
        className="pointer-events-none absolute top-0 left-0 w-[78%] max-w-[1125px]"
      />
      <Container className="relative">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,478px)_minmax(0,627px)] lg:justify-between lg:gap-x-[clamp(2rem,9.5vw,8.5rem)]">
          <div className="flex flex-col gap-10 lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-col items-center gap-3.5 text-center lg:items-start lg:text-left">
              <SectionHeading heading={data.heading} as="h1" intro />
              <p style={after(400)} className="intro text-lead">{data.description}</p>
            </div>
            <ul className="flex flex-col gap-5">
              {data.details.map((d, i) => (
                <DetailRow key={d.type} order={i} item={d} last={i === data.details.length - 1} />
              ))}
            </ul>
          </div>
          <div id="contact-form" {...reveal("right", 100)} style={after(250)} className="intro intro-right scroll-mt-24 lg:scroll-mt-[161px]">
            <ContactForm serviceOptions={data.serviceOptions} copy={data.form} />
          </div>
        </div>
      </Container>
    </section>
  );
}
