"use client";

import { useId, useRef, useState } from "react";
import Button from "@/components/common/Button";
import MediaImage from "@/components/common/MediaImage";
import { BlogArrowLeftIcon, BlogArrowRightIcon } from "@/components/common/Icons";
import SectionHeading from "@/components/common/SectionHeading";
import { cn, reveal } from "@/components/common/helper";
import { servicePages } from "@/data/services";
import type { ServicesTabsData } from "@/types/expertise";

/** Green tick used in the checklist (Figma uses the ✓ glyph in #5be38a). */
function Tick() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden className="size-3 shrink-0 text-[#5be38a]">
      <path d="M2 6.4 4.8 9 10 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const arrow =
  "grid size-[47px] shrink-0 place-items-center rounded-full transition-[transform,box-shadow,filter] duration-200 disabled:cursor-not-allowed";

/**
 * Figma: heading + pill tab bar, then a 913x439 card (copy and checklist left, photo right) with round arrows at the
 * sides. Tabs, arrows and the arrow keys all switch the service; the card slides in from the direction you moved.
 */
export default function ServicesTabs({ data }: { data: ServicesTabsData }) {
  const items = data.items;
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const base = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const item = items[active] ?? items[0];

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, next));
    if (clamped === active) return;
    setDir(clamped > active ? 1 : -1);
    setActive(clamped);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const to = e.key === "ArrowRight" ? active + 1 : e.key === "ArrowLeft" ? active - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const clamped = Math.max(0, Math.min(items.length - 1, to));
    go(clamped);
    tabRefs.current[clamped]?.focus();
  };

  if (!item) return null;

  return (
    <section id="services" className="defer-render relative mt-[var(--section-gap)] -mb-16 scroll-mt-24 pb-16">
      <div className="container-x">
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3 text-center">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead max-w-[538px]">
            {data.description}
          </p>
        </div>

        {/* tab bar */}
        <div {...reveal("up", 150)} className="mx-auto mt-8 max-w-full lg:mt-10">
          <div
            role="tablist"
            aria-label="Services"
            onKeyDown={onKey}
            className="mx-auto flex w-max max-w-full gap-2 overflow-x-auto rounded-full bg-white p-3 shadow-[0_10px_22px_rgb(31_79_255/0.11)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((it, i) => (
              <button
                key={it.tab}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`${base}-tab-${i}`}
                role="tab"
                type="button"
                aria-selected={i === active}
                aria-controls={`${base}-panel`}
                tabIndex={i === active ? 0 : -1}
                onClick={() => go(i)}
                className={cn(
                  "shrink-0 rounded-full border px-[18px] py-2.5 text-[16px] leading-[19px] font-medium whitespace-nowrap transition-colors duration-200",
                  i === active ? "border-brand bg-brand text-white" : "border-[#e6e6e6] bg-white text-[#4d4d4d] hover:border-brand/50 hover:text-brand",
                )}
              >
                {it.tab}
              </button>
            ))}
          </div>
        </div>

        {/* card with side arrows (below the card on phones) */}
        <div {...reveal("card", 100)} className="mx-auto mt-8 max-w-[1059px] lg:mt-[47px]">
          <div className="flex items-center gap-7">
            <button type="button" aria-label="Previous service" onClick={() => go(active - 1)} disabled={active === 0} className={cn(arrow, "hidden bg-[#e6e6e6] text-navy lg:grid", active !== 0 && "hover:-translate-y-0.5 hover:bg-[#dcdcdc]")}>
              <BlogArrowLeftIcon />
            </button>

            <div
              id={`${base}-panel`}
              role="tabpanel"
              aria-labelledby={`${base}-tab-${active}`}
              className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-brand/60 bg-white shadow-[0_23px_41px_rgb(1_25_112/0.15)]"
            >
              <div key={active} className={cn("grid gap-6 p-4 sm:p-[18px] lg:grid-cols-[minmax(0,319fr)_minmax(0,508fr)] lg:gap-x-[27px]", dir === 1 ? "animate-[fk-slide-in-r_0.55s_cubic-bezier(0.16,1,0.3,1)]" : "animate-[fk-slide-in-l_0.55s_cubic-bezier(0.16,1,0.3,1)]", "motion-reduce:animate-none")}>
                {/* copy */}
                <div className="relative order-2 flex flex-col justify-end px-2 pb-2 lg:order-1 lg:min-h-[403px] lg:pl-[8px] lg:pr-0">
                  <span aria-hidden className="font-heading pointer-events-none absolute top-0 left-1 bg-[linear-gradient(180deg,#010101,rgb(103_103_103/0))] bg-clip-text pb-3 text-[96px] leading-[1.1] font-semibold text-transparent opacity-[.06] lg:top-[34px] lg:text-[137px]">
                    {item.number}
                  </span>
                  <h3 className="font-heading relative text-[30px] leading-[1.1] font-semibold tracking-[-0.02em] text-ink-black lg:text-[36px]">{item.title}</h3>
                  <p className="relative mt-3.5 text-[17px] leading-[1.5] text-body lg:text-[18px] lg:leading-[27px]">{item.text}</p>
                  <ul className="relative mt-5 flex flex-col gap-[9px]">
                    {item.checklist.map((c) => (
                      <li key={c} className="flex items-center gap-2 text-[16px] leading-6 text-ink-black">
                        <span>{c}</span>
                        <span aria-hidden className="h-0 flex-1 border-t border-dotted border-[#b3b3b3]" />
                        <Tick />
                      </li>
                    ))}
                  </ul>
                </div>
                {/* photo + button */}
                <div className="relative order-1 lg:order-2">
                  <MediaImage image={item.image} aspect="508 / 403" sizes="(min-width: 1024px) 508px, 90vw" className="rounded-[14px] bg-[#d9d9d9]" />
                  <PhotoLink href={servicePages.find((p) => p.name === item.title) ? `/services/${servicePages.find((p) => p.name === item.title)!.slug}` : item.ctaHref} label={servicePages.some((p) => p.name === item.title) ? "Learn more" : item.ctaLabel} />
                </div>
              </div>
            </div>

            <button type="button" aria-label="Next service" onClick={() => go(active + 1)} disabled={active === items.length - 1} className={cn(arrow, "hidden lg:grid", active === items.length - 1 ? "bg-[#e6e6e6] text-navy" : "bg-brand text-white shadow-[0_10px_24px_rgb(18_86_255/0.45)] hover:-translate-y-0.5 hover:brightness-110")}>
              <BlogArrowRightIcon />
            </button>
          </div>

          {/* phone arrows */}
          <div className="mt-5 flex justify-center gap-4 lg:hidden">
            <button type="button" aria-label="Previous service" onClick={() => go(active - 1)} disabled={active === 0} className={cn(arrow, "bg-[#e6e6e6] text-navy")}>
              <BlogArrowLeftIcon />
            </button>
            <button type="button" aria-label="Next service" onClick={() => go(active + 1)} disabled={active === items.length - 1} className={cn(arrow, active === items.length - 1 ? "bg-[#e6e6e6] text-navy" : "bg-brand text-white shadow-[0_10px_24px_rgb(18_86_255/0.45)]")}>
              <BlogArrowRightIcon />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Get help with this →" gradient pill sitting on the bottom-left of the photo. */
function PhotoLink({ href, label }: { href: string; label: string }) {
  return (
    <Button href={href} size="md" arrow={false} className="!absolute !bottom-[10px] !left-[10px] !h-[44px] !gap-2 !bg-[linear-gradient(180deg,#1256ff,#0088ff)] !px-[15px] !text-[16px] !font-medium">
      {label}
      <span aria-hidden className="ml-2">→</span>
    </Button>
  );
}
