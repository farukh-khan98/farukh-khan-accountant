import Container from "@/components/common/Container";
import MediaImage from "@/components/common/MediaImage";
import SectionHeading from "@/components/common/SectionHeading";
import { cn } from "@/components/common/helper";
import type { LearningCard, LearningData } from "@/types/about";
import { reveal } from "@/components/common/helper";

function Card({ card, className, delay = 0 }: { card: LearningCard; className?: string; delay?: number }) {
  const photo = (
    <MediaImage image={card.image} aspect="354 / 212" sizes="(min-width: 1024px) 354px, 90vw" className="shrink-0 rounded-2xl" />
  );
  const text = (
    <div className="flex flex-col gap-3">
      <h3 className="font-heading text-[20px] leading-5 font-semibold text-ink-black">{card.title}</h3>
      <p className="text-[16px] leading-6 text-ink-black/80">{card.text}</p>
    </div>
  );
  return (
    <article
      {...reveal("card", delay)}
      className={cn(
        "flex flex-col gap-6 rounded-2xl border border-[#e6e6e6] bg-white p-[18px] shadow-[0_18px_16.1px_rgb(0_0_0/0.03)] xl:min-h-[370px]",
        className,
      )}
    >
      {card.imagePosition === "bottom" ? (
        <>
          {text}
          {photo}
        </>
      ) : (
        <>
          {photo}
          {text}
        </>
      )}
    </article>
  );
}

/**
 * Figma: "Hero" 1440x814 on #f5f5f5: centered heading, three 390x370 cards (the middle one sits 45px lower
 * with its photo below the text) over a blue-to-white diagonal wave that fills the bottom 429px.
 */
export default function LearningSection({ data }: { data: LearningData }) {
  return (
    <section id="learning" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24 overflow-hidden bg-canvas pt-12 pb-16 lg:pt-[62px] lg:pb-[145px]">
      {/* blue wave: Figma vector 1449x429, #153689 to #0088ff to white */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[clamp(14rem,29.8vw,26.8rem)] [clip-path:polygon(0_44%,100%_0,100%_100%,0_100%)] bg-[linear-gradient(180deg,#153689_15%,#0088ff_54%,#fff_91%)]"
      />
      <Container className="relative">
        <div className="mx-auto flex max-w-[703px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
        </div>
        <div className="mx-auto mt-10 grid max-w-[440px] gap-6 lg:mt-[51px] lg:max-w-none lg:grid-cols-3 lg:items-start lg:gap-x-[clamp(1rem,2.43vw,2.1875rem)]">
          {data.cards.map((card, i) => (
            <Card key={card.title} card={card} delay={i * 150} className={i === 1 ? "lg:mt-[45px]" : undefined} />
          ))}
        </div>
      </Container>
    </section>
  );
}
