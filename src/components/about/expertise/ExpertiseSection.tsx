import Container from "@/components/common/Container";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import type { ExpertiseData } from "@/types/about";
import { reveal } from "@/components/common/helper";

/** Figma: image 616x663 on the left, heading + paragraph + four 282x217 cards (#e8ebf3 at 60%) on the right. */
export default function ExpertiseSection({ data }: { data: ExpertiseData }) {
  return (
    <section id="expertise" className="defer-render relative mt-[clamp(2.5rem,5.07vw,4.5625rem)] scroll-mt-24">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,616fr)_minmax(0,586fr)] lg:items-stretch lg:gap-x-[38px]">
          <div {...reveal("image")} className="mx-auto w-full max-w-[616px] lg:max-w-none">
            <MediaImage
              image={data.image}
              aspect="616 / 663"
              sizes="(min-width: 1024px) 616px, 100vw"
              className="rounded-2xl bg-[#d9d9d9]"
            />
          </div>
          <div className="flex flex-col text-center lg:text-left">
            <div className="flex flex-col gap-3.5">
              <SectionHeading heading={data.heading} />
              <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
            </div>
            <ul className="mt-6 grid gap-[22px] sm:grid-cols-2 lg:mt-[21px]">
              {data.items.map((item, i) => (
                <li
                  key={item.number}
                  {...reveal("card", 200 + i * 130)}
                  className="relative flex min-h-[190px] flex-col justify-end rounded-2xl bg-[#e8ebf3]/60 p-[18px] text-left sm:min-h-[217px]"
                >
                  <span
                    aria-hidden
                    className="font-heading absolute top-[10px] left-[18px] bg-[linear-gradient(180deg,#010101,rgb(103_103_103/0))] bg-clip-text pb-2 text-[64px] leading-[1.15] font-semibold text-transparent opacity-[.05] sm:text-[85px]"
                  >
                    {item.number}
                  </span>
                  <h3 className="font-heading text-[20px] leading-5 font-semibold text-ink-black">{item.title}</h3>
                  <p className="mt-3 text-[16px] leading-6 text-ink-black/80">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
