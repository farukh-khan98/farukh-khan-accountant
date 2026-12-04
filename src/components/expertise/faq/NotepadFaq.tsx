"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import SectionHeading from "@/components/common/SectionHeading";
import { cn, reveal } from "@/components/common/helper";
import type { NotepadFaqData } from "@/types/expertise";

const pad = (n: number) => `Q.${String(n).padStart(2, "0")}`;

/**
 * Figma: question list on the left (the open one is a white pill with a chevron), the answer written on a ruled notepad
 * on the right. Click or use the arrow keys to switch. On phones the notepad opens right under the chosen question.
 */
export default function NotepadFaq({ data }: { data: NotepadFaqData }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const item = data.items[active] ?? data.items[0];

  const choose = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(data.items.length - 1, i));
    setActive(next);
    if (focus) refs.current[next]?.focus();
  };
  // Up/Down move between questions (the list is a set of buttons, so Tab still reaches each one too).
  const onKey = (e: React.KeyboardEvent) => {
    const to = e.key === "ArrowDown" ? active + 1 : e.key === "ArrowUp" ? active - 1 : e.key === "Home" ? 0 : e.key === "End" ? data.items.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    choose(to, true);
  };

  if (!item) return null;

  const note = (
    <div className="relative">
      {/* the page underneath, peeking out above the notepad */}
      <span aria-hidden className="absolute -top-2.5 inset-x-6 h-6 rounded-t-[18px] border border-[#e1e8f7] bg-white/70" />
      <div className="relative overflow-hidden rounded-[22px] border border-[#e6ebf5] bg-white shadow-[0_28px_50px_-24px_rgb(17_24_60/0.32)]">
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_31px,#e7ecf7_31px)] [background-size:100%_32px] [background-position:0_6px]" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-8 w-px bg-[#bcd0fa] sm:left-11" />
        <div key={active} className="relative animate-[fk-note-in_0.55s_cubic-bezier(0.16,1,0.3,1)] px-5 py-7 pl-12 motion-reduce:animate-none sm:px-8 sm:pt-8 sm:pb-7 sm:pl-[64px]">
          <p className="font-heading text-[14px] leading-8 text-brand">{pad(active + 1)}</p>
          <h3 className="font-heading text-[24px] leading-8 font-semibold text-[#111] sm:text-[28px]">{item.question}</h3>
          <p className="mt-3 text-[16px] leading-8 text-[#333]">{item.answer}</p>
          <Link href={data.footerLink.href} prefetch={false} className="mt-3 inline text-[16px] leading-8 font-semibold text-[#1f4fff] hover:underline">
            {data.footerLink.label}
            <span aria-hidden className="ml-1.5 inline-block">→</span>
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <section id="faq" className="defer-render relative mt-[var(--section-gap)] -mb-16 scroll-mt-24 pb-16">
      <div className="container-x">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={data.heading} />
          <p {...reveal("up", 250)} className="text-lead">
            {data.description}
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-[1048px] gap-6 lg:mt-[58px] lg:grid-cols-[minmax(0,471fr)_minmax(0,520fr)] lg:gap-x-[56px]">
          <ul aria-label="Questions" onKeyDown={onKey} className="flex flex-col gap-1.5 lg:pt-[18px]">
            {data.items.map((q, i) => {
              const on = i === active;
              return (
                <li key={q.question} {...reveal("up", i * 80)}>
                  <button
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    id={`${base}-q-${i}`}
                    type="button"
                    aria-expanded={on}
                    aria-controls={`${base}-note`}
                    onClick={() => choose(i)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-[14px] px-3.5 py-[17px] text-left transition-[background-color,box-shadow] duration-300",
                      on ? "bg-white shadow-[0_10px_26px_rgb(17_24_60/0.10)]" : "hover:bg-[#f4f6fb]",
                    )}
                  >
                    <span className={cn("font-heading w-10 shrink-0 text-[14px] leading-3 transition-colors", on ? "text-brand" : "text-[#5a5e68]")}>{pad(i + 1)}</span>
                    <span className="flex-1 text-[16px] leading-6 font-medium text-[#111]">{q.question}</span>
                    <svg aria-hidden viewBox="0 0 24 24" className={cn("size-[18px] shrink-0 text-brand transition-[opacity,transform] duration-300", on ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0")} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </button>
                  {/* phones: the notepad opens right under the chosen question */}
                  {on ? <div className="mt-3 mb-2 lg:hidden">{note}</div> : null}
                </li>
              );
            })}
          </ul>

          <div id={`${base}-note`} role="region" aria-live="polite" aria-labelledby={`${base}-q-${active}`} className="hidden lg:block" {...reveal("right", 150)}>
            {note}
          </div>
        </div>
      </div>
    </section>
  );
}
