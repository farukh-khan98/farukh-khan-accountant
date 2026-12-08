import Button from "@/components/common/Button";
import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import { after } from "@/components/common/helper";
import type { AboutHeroData } from "@/types/about";
import { CurrentCard, ExperienceCard } from "./HeroInfoCards";

/**
 * Figma: "Hero" 1440x833 on #f5f5f5. From lg up the content sits on a 1240-wide stage whose sizes are
 * all container units (1cqw = 12.4px at 1440), so it scales as one picture. Below lg it becomes a
 * centered column: heading, portrait, cards, text, button.
 */
export default function AboutHero({ data }: { data: AboutHeroData }) {
  return (
    <section id="top" className="relative overflow-hidden bg-canvas pt-[104px] pb-12 lg:pb-0 lg:pt-0">
      <CmsImage image={data.texture} priority className="pointer-events-none absolute inset-0 size-full object-cover" sizes="(min-width: 1600px) 1600px, 100vw" />
      <CmsImage
        image={data.rays}
        sizes="min(78vw, 1125px)"
        parallax={0.08}
        className="pointer-events-none absolute top-0 right-0 w-[78%] max-w-[1125px] rotate-180 select-none"
      />

      <Container className="relative">
        <div className="relative flex flex-col items-center gap-8 text-center lg:block lg:aspect-[1240/833] lg:text-left lg:[container-type:inline-size]">
          <SectionHeading
            heading={data.heading}
            as="h1"
            size="h1"
            className="max-w-[450px] lg:absolute lg:top-[11.13cqw] lg:left-0 lg:w-[36.3cqw] lg:max-w-none lg:!text-[5.48cqw]"
          />

          {/* Portrait with its blue glow. Everything inside is sized as a share of the portrait. */}
          <div className="intro-rise relative w-[min(100%,420px)] [container-type:inline-size] lg:absolute lg:top-[12.1cqw] lg:left-[25.4cqw] lg:w-[49.27cqw]">
            <span
              aria-hidden
              className="absolute top-[8.2%] -left-[0.8%] h-[79%] w-[101.1%] rounded-full bg-[linear-gradient(115deg,#153689,#0088ff)] opacity-[.54] blur-[19.2cqw]"
            />
            <span aria-hidden className="absolute top-[19.4%] -left-[6.4%] h-[64.6%] w-[108.3%] rounded-full bg-brand opacity-[.54] blur-[19.2cqw]" />
            <MediaImage
              image={data.portrait}
              aspect="611 / 805"
              priority
              sizes="(min-width: 1024px) 49vw, 420px"
              // Below lg the photo is cropped at the waist and fades into the page with a soft fade (on desktop it runs under the ticker).
              className="relative max-lg:!aspect-[611/640] max-lg:[mask-image:linear-gradient(to_bottom,#000_70%,transparent_100%)]"
              imgClassName="max-lg:!object-top"
            />
            {/* soft white fade at the bottom of the photo */}
            <span
              aria-hidden
              className="absolute top-[65.7%] -left-[4.7%] h-[28.9%] w-[109.5%] bg-[linear-gradient(180deg,rgb(255_255_255/0),#fff)] opacity-[.89] blur-[4.4cqw]"
            />
          </div>

          <div className="grid w-full max-w-[420px] gap-4 sm:max-w-[460px] lg:contents">
            <ExperienceCard data={data.experience} style={after(750)} className="intro intro-pop float-slow lg:absolute lg:top-[30.56cqw] lg:left-[60.65cqw] lg:w-[15.4cqw]" />
            <CurrentCard data={data.current} style={after(950)} className="intro intro-pop float-slower lg:absolute lg:top-[43.31cqw] lg:left-[18.87cqw] lg:w-[25.65cqw]" />
          </div>
          <CmsImage image={data.arrow} style={after(1150)} className="intro intro-pop pointer-events-none hidden lg:absolute lg:top-[41.05cqw] lg:left-[13.55cqw] lg:block lg:w-[4.35cqw]" />

          <div className="flex max-w-[460px] flex-col items-center lg:absolute lg:top-[43.55cqw] lg:left-[71.29cqw] lg:w-[28.7cqw] lg:max-w-none lg:items-start">
            <p style={after(500)} className="intro text-[17px] leading-[1.5] text-body lg:text-[clamp(14px,1.45cqw,18px)]">{data.description}</p>
            <div className="intro mt-8 lg:mt-[clamp(1.5rem,3.2cqw,2.5rem)]" style={after(650)}>
              <Button href={data.cta.href} arrow>
                {data.cta.label}
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
