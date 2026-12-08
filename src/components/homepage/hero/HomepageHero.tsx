import DeferredCmsImage from "@/components/common/DeferredCmsImage";
import Button from "@/components/common/Button";
import Container from "@/components/common/Container";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import type { HeroData } from "@/types/home";
import { after } from "@/components/common/helper";
import HeroBadge from "./HeroBadge";
import HeroGlassCards from "./HeroGlassCards";
import HeroStats from "./HeroStats";

/** Figma: "Hero" frame 1440x854, bg #f5f5f5 with light-ray image top-left. */
export default function HomepageHero({ data }: { data: HeroData }) {
  return (
    <section id="top" className="relative overflow-hidden bg-canvas pt-[104px] pb-12 lg:pt-[146px] lg:pb-[60px]">
      <DeferredCmsImage
        image={data.bgImage}
        sizes="min(78vw, 1125px)"
        className="pointer-events-none absolute top-0 left-0 w-[78%] max-w-[1125px] select-none"
      />
      <Container className="relative">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,612fr)_minmax(0,587fr)] lg:gap-x-[51px] lg:gap-y-0">
          <div className="text-center max-md:order-2 lg:pt-[10px] lg:text-left">
            <SectionHeading heading={data.heading} as="h1" size="h1" />
            <p className="intro text-lead-lg mx-auto mt-5 max-w-[612px] lg:mx-0" style={after(450)}>{data.description}</p>
            <div className="intro mt-8 flex justify-center lg:mt-10 lg:justify-start" style={after(600)}>
              <Button href={data.cta.href} arrow>
                {data.cta.label}
              </Button>
            </div>
            <HeroStats stats={data.stats} />
          </div>

          {/* Portrait card + glass cards */}
          {/* Below md this wrapper dissolves so photo → text → cards can be ordered as one column. */}
          <div className="relative mx-auto w-full max-w-[587px] max-md:contents lg:-mr-[10px] lg:max-w-none">
            <MediaImage
              image={data.portrait}
              aspect="587 / 649"
              priority
              sizes="(min-width: 1024px) 587px, 100vw"
              fit="contain"
              // Below md the photo is cropped above the envelope (it is baked into the image).
              className="intro-rise overflow-visible max-md:order-1 max-md:mx-auto max-md:max-w-[587px] max-md:!aspect-[587/436] max-md:overflow-hidden max-md:rounded-[30px]"
              imgClassName="max-md:!object-cover max-md:!object-top"
            >
              <HeroBadge name={data.badge} />
            </MediaImage>
            <HeroGlassCards survey={data.survey} chat={data.chat} />
          </div>
        </div>
      </Container>
    </section>
  );
}
