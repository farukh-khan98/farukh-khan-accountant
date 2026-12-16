import CmsImage from "@/components/common/CmsImage";
import Button from "@/components/common/Button";
import Container from "@/components/common/Container";
import ScrollSlider from "@/components/common/ScrollSlider";
import SectionHeading from "@/components/common/SectionHeading";
import type { ServicesData } from "@/types/home";
import ServiceCard from "./ServiceCard";
import { reveal } from "@/components/common/helper";
import { getServicePages } from "@/sanity/lib/fetch";

/** Figma: 1440x457 — left copy (389w), slider of 292x406 cards bleeding off the right edge. */
export default async function ServicesSection({ data }: { data: ServicesData }) {
  const services = await getServicePages();
  return (
    <section id="expertise" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24 overflow-hidden">
      <CmsImage
        image={data.ringImage}
        parallax={0.1}
        className="pointer-events-none absolute -bottom-[3%] -left-[7%] hidden w-[24%] max-w-[349px] lg:block"
      />
      <Container className="relative">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,389px)_minmax(0,1fr)] lg:gap-x-[clamp(2rem,7.5vw,6.75rem)]">
          <div className="flex flex-col items-center gap-4 text-center lg:items-start lg:pt-0 lg:text-left">
            <SectionHeading heading={data.heading} />
            <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
            <div {...reveal("up", 380)}>
              <Button href={data.cta.href} className="mt-3 lg:mt-6">
                {data.cta.label}
              </Button>
            </div>
          </div>

          <div {...reveal("right", 150)} className="min-w-0">
            <ScrollSlider
              highlight="first"
              className="min-w-0 lg:-mr-[var(--page-x)]"
              trackClassName="-mt-4 -ml-8 gap-6 scroll-pl-8 pt-4 pb-14 pl-8 -mr-[var(--page-x)] pr-[var(--page-x)]"
            >
              {data.items.map((item) => (
                <ServiceCard key={item.title} item={item} services={services} />
              ))}
            </ScrollSlider>
          </div>
        </div>
      </Container>
    </section>
  );
}
