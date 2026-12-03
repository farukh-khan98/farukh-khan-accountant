import CmsImage from "@/components/common/CmsImage";
import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import type { ProcessData, ProcessStep } from "@/types/about";
import { reveal } from "@/components/common/helper";

/** Ring/number colour per step (Figma: #b8ccff, #5989ff, #1256ff). */
const tones = ["#b8ccff", "#5989ff", "#1256ff"];

/** Where each icon sits on the triangle, as % of the triangle (Figma: icons at (289,70), (349,204), (413,340) of 533x427). */
const iconSpots = [
  { left: "54.2%", top: "16.4%", width: "11.3%" },
  { left: "65.5%", top: "47.8%", width: "11.6%" },
  { left: "77.5%", top: "79.6%", width: "11.3%" },
];

/** Staggered position of each step (Figma: (395,9), (467,150), (551,292) in the 1021px composition). */
const stepSpots = [
  "lg:absolute lg:top-[0.88cqw] lg:left-[38.7cqw]",
  "lg:absolute lg:top-[14.69cqw] lg:left-[45.74cqw]",
  "lg:absolute lg:top-[28.6cqw] lg:left-[53.97cqw]",
];

function Step({ step, tone, className, delay = 0 }: { step: ProcessStep; tone: string; className?: string; delay?: number }) {
  return (
    <li {...reveal("right", delay)} className={`flex items-center gap-[1.5rem] lg:gap-[2.94cqw] ${className ?? ""}`}>
      {/* The number is generated content: the pale step-1 colour is a design choice (decorative, the list order already says "1, 2, 3"). */}
      <span
        aria-hidden
        data-n={step.number}
        className="font-heading-light-italic grid size-[72px] shrink-0 place-items-center rounded-full border-[6px] bg-white text-[34px] leading-none before:content-[attr(data-n)] lg:size-[9.4cqw] lg:border-[0.78cqw] lg:text-[4.48cqw]"
        style={{ borderColor: tone, color: tone }}
      />
      <div className="flex flex-col gap-3 lg:max-w-[34.7cqw] lg:gap-[1.18cqw]">
        <h3 className="font-heading text-[20px] leading-5 font-semibold text-ink-black lg:text-[1.96cqw] lg:leading-[1.96cqw]">{step.title}</h3>
        <p className="text-[16px] leading-6 text-ink-black/80 lg:text-[1.76cqw] lg:leading-[2.64cqw]">{step.text}</p>
      </div>
    </li>
  );
}

/**
 * Figma: "Hero" 1440x825 on #f5f5f5 with light rays top-left. The 1021x427 composition (triangle + three
 * staggered steps) scales as one picture from lg up; below lg the steps stack under the triangle.
 */
export default function ProcessSection({ data }: { data: ProcessData }) {
  return (
    <section id="process" className="defer-render relative mt-[var(--section-gap)] scroll-mt-24 overflow-hidden bg-canvas py-12 lg:pt-[65px] lg:pb-[82px]">
      <CmsImage
        image={data.rays}
        sizes="min(78vw, 1125px)"
        parallax={0.08}
        className="pointer-events-none absolute top-0 left-0 w-[78%] max-w-[1125px] select-none"
      />
      <Container className="relative">
        <div className="mx-auto flex max-w-[823px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead">{data.description}</p>
        </div>

        <div className="relative mx-auto mt-10 flex max-w-[1021px] flex-col gap-10 lg:mt-[64px] lg:block lg:aspect-[1021/427] lg:[container-type:inline-size]">
          <div {...reveal("left", 100)} className="relative mx-auto w-[min(78%,340px)] lg:absolute lg:top-0 lg:left-0 lg:mx-0 lg:w-[52.2%]">
            <CmsImage image={data.triangle} className="w-full" sizes="(min-width: 1024px) 533px, 340px" />
            {data.steps.map((step, i) => (
              <CmsImage key={step.number} image={step.icon} className="absolute h-auto" sizes="64px" style={iconSpots[i % iconSpots.length]} />
            ))}
          </div>
          <ol className="flex flex-col gap-6 lg:contents">
            {data.steps.map((step, i) => (
              <Step key={step.number} step={step} tone={tones[i % tones.length]} delay={250 + i * 200} className={stepSpots[i % stepSpots.length]} />
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
