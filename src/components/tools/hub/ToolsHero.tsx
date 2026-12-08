import type { ReactNode } from "react";
import SectionHeading from "@/components/common/SectionHeading";
import { cn } from "@/components/common/helper";
import type { AccentHeading } from "@/types/common";

/** Outline of the chart behind the hero, in the 1440 x 700 Figma frame. */
const CHART =
  "M0 505 L22 535 40 560 80 590 112 600 140 640 160 670 184 630 200 700 230 688 244 700 274 650 288 700 598 700 610 644 626 700 690 700 720 540 748 556 780 570 820 500 850 536 900 496 912 470 940 450 962 468 986 404 1008 385 1040 300 1056 270 1080 350 1100 360 1120 410 1150 430 1170 380 1190 320 1222 320 1250 240 1272 250 1290 200 1306 205 1320 150 1345 135 1360 110 1390 40 1410 100 1440 120 L1440 700 0 700 Z";
const DOTS = [[904, 488], [986, 404], [1222, 320], [1418, 104]];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONS: Record<string, ReactNode> = {
  free: (
    <>
      <circle cx="12" cy="12" r="10" {...stroke} strokeDasharray="2.5 2" />
      <circle cx="12" cy="12" r="7" {...stroke} />
      <text x="12" y="14" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="currentColor">FREE</text>
    </>
  ),
  login: (
    <>
      <circle cx="10" cy="7.5" r="4" {...stroke} />
      <path d="M3 21c0-4 3-6.500 7-6.500 1.300 0 2.500.3 3.500.8" {...stroke} />
      <circle cx="18" cy="18" r="3.500" {...stroke} />
      <path d="m15.600 20.400 4.800-4.800" {...stroke} />
    </>
  ),
  browser: (
    <>
      <rect x="2.500" y="4" width="19" height="16" rx="2" {...stroke} />
      <path d="M2.500 8.500h19M5.500 6.300h.1M8 6.300h.1M8 14.500h8" {...stroke} />
    </>
  ),
  india: (
    <>
      <path d="M5 21V8l4-4 4 4v13M13 12h6v9M3 21h18" {...stroke} />
      <path d="M8 10h2M8 13.500h2M8 17h2M15.500 15h1M15.500 18h1" {...stroke} />
    </>
  ),
};
const iconFor = (label: string) => (/free/i.test(label) ? "free" : /login|sign/i.test(label) ? "login" : /browser|device/i.test(label) ? "browser" : "india");

/** Figma positions of the floating badges (left / top as a share of the 1440 x 700 hero), by order of the chips. */
const SPOTS = ["left-[48.75%] top-[68.8%]", "left-[62.2%] top-[45.4%]", "left-[75.7%] top-[65.7%]", "left-[76.4%] top-[24.8%]"];

/** A badge pops in, then keeps floating gently (the two moves live on different elements so they don't fight). */
function Badge({ label, order, className }: { label: string; order: number; className?: string }) {
  return (
    <li
      className={cn("animate-[fk-note-in_0.7s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none", className)}
      style={{ animationDelay: `${0.55 + order * 0.14}s` }}
    >
      <span
        className="block h-full animate-[fk-float_5s_ease-in-out_infinite] rounded-2xl border border-white/70 bg-white/55 p-1 shadow-[0_18px_30px_-14px_rgb(23_66_160/0.35)] backdrop-blur-sm motion-reduce:animate-none"
        style={{ animationDelay: `${1.3 + order * 0.6}s` }}
      >
        <span className="flex h-full items-center gap-2 rounded-xl bg-white px-2.5 py-2.5 text-[13px] leading-[18px] text-ink-black sm:px-4 sm:text-[15px] lg:gap-2.5 lg:px-5 lg:py-3 lg:text-[clamp(14px,1.39vw,20px)] lg:leading-[30px] lg:whitespace-nowrap">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0 text-brand sm:size-6 lg:size-[clamp(20px,1.95vw,28px)]">
            {ICONS[iconFor(label)]}
          </svg>
          {label}
        </span>
      </span>
    </li>
  );
}

/** Figma "Tools" hero: grid + area chart on a blue wash, big heading on the left, four floating badges on the right. */
export default function ToolsHero({ heading, lead, chips }: { heading: AccentHeading; lead: string; chips: string[] }) {
  return (
    <section className="print-hide relative overflow-hidden bg-[linear-gradient(180deg,#d3ddff_0%,#c3d8fd_55%,#b4d0fc_100%)] lg:h-[clamp(560px,48.6vw,700px)]">
      {/* grid */}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,rgb(18_86_255/0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgb(18_86_255/0.09)_1px,transparent_1px)] bg-[size:88px_88px]" />
      <svg aria-hidden viewBox="0 0 1440 700" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[44%] w-full animate-[fk-chart-in_1.6s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none lg:h-full">
        <defs>
          <linearGradient id="tools-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a9c8fb" stopOpacity="0.35" />
            <stop offset="1" stopColor="#8dbbfa" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path d={CHART} fill="url(#tools-area)" />
        {DOTS.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="5" fill="#5b93f0" className="hidden animate-pulse motion-reduce:animate-none lg:block" />
        ))}
      </svg>

      <div className="container-x relative h-full pt-[112px] pb-10 lg:pt-[clamp(140px,12.7vw,183px)] lg:pb-0">
        <div className="mx-auto max-w-[560px] text-center lg:mx-0 lg:text-left">
          <SectionHeading
            heading={heading}
            as="h1"
            size="h1"
            breakAfterLead
            intro
            className="mx-auto max-w-[480px] !text-[36px] !leading-[44px] sm:!text-[46px] sm:!leading-[56px] lg:mx-0 lg:!text-left lg:!text-[clamp(44px,4.17vw,60px)] lg:!leading-[1.25]"
          />
          <p className="mt-4 animate-[fk-note-in_0.8s_cubic-bezier(0.16,1,0.3,1)_0.45s_both] text-[16px] leading-[26px] text-[#3f4350] motion-reduce:animate-none lg:mt-5 lg:text-[clamp(16px,1.39vw,20px)] lg:leading-[1.5]">{lead}</p>
        </div>
        {/* phones and tablets: a tidy 2 x 2 grid instead of a long column */}
        <ul aria-label="Tool guarantees" className="mx-auto mt-7 grid max-w-[520px] grid-cols-2 gap-2.5 sm:gap-3.5 lg:hidden">
          {chips.map((c, i) => (
            <Badge key={c} label={c} order={i} />
          ))}
        </ul>
      </div>

      <ul aria-label="Tool guarantees" className="hidden lg:block">
        {chips.slice(0, SPOTS.length).map((c, i) => (
          <Badge key={c} label={c} order={i} className={cn("absolute", SPOTS[i])} />
        ))}
      </ul>
    </section>
  );
}
