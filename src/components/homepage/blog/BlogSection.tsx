import Button from "@/components/common/Button";
import Container from "@/components/common/Container";
import ScrollSlider from "@/components/common/ScrollSlider";
import SectionHeading from "@/components/common/SectionHeading";
import type { BlogData } from "@/types/home";
import BlogCard from "./BlogCard";
import { reveal } from "@/components/common/helper";

/** Figma: 1440x680 — centered heading, 3 cards in view (350x436, 24 gap) with side arrows to slide to more, Explore More. */
export default function BlogSection({ data }: { data: BlogData }) {
  return (
    <section id="insights" className="defer-render relative mt-[var(--section-gap)] -mb-16 scroll-mt-24 pb-16">
      <Container>
        <div className="mx-auto flex max-w-[575px] flex-col items-center gap-4 text-center">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
        </div>

        <div {...reveal("up", 120)} className="mx-auto mt-10 max-w-[1098px] lg:mt-[41px]">
          <ScrollSlider
            highlight="center"
            arrows="sides"
            trackClassName="-mx-[var(--page-x)] scroll-pl-[var(--page-x)] gap-6 px-[var(--page-x)] pt-1 pb-10 xl:mx-0 xl:scroll-pl-0 xl:[justify-content:safe_center] xl:px-0 xl:pb-14"
          >
            {data.posts.map((p) => (
              <BlogCard key={p.title} post={p} readMoreLabel={data.readMoreLabel} />
            ))}
          </ScrollSlider>
        </div>

        <div {...reveal("fade", 200)} className="mt-8 flex justify-center xl:-mt-6">
          <Button href={data.cta.href}>{data.cta.label}</Button>
        </div>
      </Container>
    </section>
  );
}
