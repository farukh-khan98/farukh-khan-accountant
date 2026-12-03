import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import RichText from "@/components/common/RichText";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import type { AboutData } from "@/types/home";
import AboutPointItem from "./AboutPointItem";
import { reveal } from "@/components/common/helper";

/** Figma: "2nd Section" 1440x711 — centered heading, photo (613x463) left, points right (552w). */
export default function AboutSection({ data }: { data: AboutData }) {
  return (
    <section id="about" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24">
      <CmsImage
        image={data.bgImage}
        sizes="min(78vw, 1125px)"
        parallax={0.08}
        className="pointer-events-none absolute right-0 bottom-0 hidden w-[78%] max-w-[1125px] lg:block"
      />
      <Container className="relative">
        <div className="mx-auto max-w-[923px] text-center">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead mx-auto mt-4">
            <RichText text={data.intro} />
          </p>
        </div>

        <div className="mt-10 grid items-center gap-10 lg:mt-[59px] lg:grid-cols-[minmax(0,613fr)_minmax(0,552fr)] lg:gap-x-[39px]">
          <div {...reveal("image")}>
            <MediaImage
              image={data.photo}
              aspect="614 / 460"
              sizes="(min-width: 1024px) 614px, 100vw"
              className="overflow-visible"
              fit="contain"
            />
          </div>
          <div {...reveal("right", 120)} className="flex flex-col gap-[18px]">
            <p className="text-lead">{data.body}</p>
            <ul className="flex flex-col">
              {data.points.map((p, i) => (
                <AboutPointItem key={p.title} point={p} last={i === data.points.length - 1} />
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
