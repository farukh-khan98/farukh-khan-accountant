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

  /**
   * The ruled notepad. Every line of text sits on the ruling (all line heights equal --rule), so nothing is struck through.
   * `compact` is the phone version, folded into the question's own card: no outer frame, a tighter ruling.
   */
  const renderNote = (compact: boolean) => {
    const words = data.footerLink.label.split(" ");
    const lastWord = words.pop() ?? "";
    return (
      <div className={cn("relative", !compact && "[--rule:32px]", compact && "[--rule:28px] sm:[--rule:32px]")}>
        {/* the page underneath, peeking out above the notepad (desktop only) */}
        {!compact ? <span aria-hidden className="absolute -top-2.5 inset-x-6 h-6 rounded-t-[18px] border border-[#e1e8f7] bg-white/70" /> : null}
        <div className={cn("relative overflow-hidden bg-white", compact ? "bg-[#fbfcff]" : "rounded-[22px] border border-[#e6ebf5] shadow-[0_28px_50px_-24px_rgb(17_24_60/0.32)]")}>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: "linear-gradient(to bottom, transparent calc(var(--rule) - 1px), #e4eaf8 calc(var(--rule) - 1px))", backgroundSize: "100% var(--rule)" }}
          />
          <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 w-px bg-[#bcd0fa]", compact ? "left-9 sm:left-11" : "left-11")} />
          <div
            key={`${compact}-${active}`}
            className={cn(
              "relative animate-[fk-note-in_0.55s_cubic-bezier(0.16,1,0.3,1)] py-[var(--rule)] motion-reduce:animate-none",
              compact ? "pr-4 pl-[52px] sm:pr-8 sm:pl-[64px]" : "pr-8 pl-[64px]",
            )}
          >
            {/* on phones the question is already the card header, so it is not repeated on the notepad */}
            {!compact ? (
              <>
                <p className="font-heading text-[13px] leading-[var(--rule)] font-medium tracking-wide text-brand">{pad(active + 1)}</p>
                <h3 className="font-heading text-[28px] leading-[var(--rule)] font-semibold text-[#111]">{item.question}</h3>
              </>
            ) : null}
            <p className={cn("leading-[var(--rule)] text-[#333]", compact ? "text-[15px] sm:text-[16px]" : "mt-0 text-[16px]")}>{item.answer}</p>
            <Link href={data.footerLink.href} prefetch={false} className="group mt-[var(--rule)] block text-[15px] leading-[var(--rule)] font-semibold text-[#1f4fff] hover:underline sm:text-[16px]">
              {words.join(" ")}{" "}
              {/* the last word and the arrow never split across lines */}
              <span className="whitespace-nowrap">
                {lastWord}
                <span aria-hidden className="ml-1.5 inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    );
  };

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
          <ul aria-label="Questions" onKeyDown={onKey} className="flex flex-col gap-3 lg:gap-1.5 lg:pt-[18px]">
            {data.items.map((q, i) => {
              const on = i === active;
              return (
                <li
                  key={q.question}
                  {...reveal("up", i * 80)}
                  className={cn(
                    "max-lg:overflow-hidden max-lg:rounded-2xl max-lg:border max-lg:bg-white max-lg:transition-[border-color,box-shadow] max-lg:duration-300",
                    on ? "max-lg:border-brand/35 max-lg:shadow-[0_16px_34px_-18px_rgb(18_86_255/0.4)]" : "max-lg:border-[#e6ebf5] max-lg:shadow-[0_8px_20px_-14px_rgb(17_24_60/0.25)]",
                  )}
                >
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
                      "flex w-full items-center gap-3 px-3.5 py-4 text-left transition-[background-color,box-shadow] duration-300 lg:gap-4 lg:rounded-[14px] lg:py-[17px]",
                      on ? "lg:bg-white lg:shadow-[0_10px_26px_rgb(17_24_60/0.10)]" : "lg:hover:bg-[#f4f6fb]",
                    )}
                  >
                    <span
                      className={cn(
                        "font-heading shrink-0 text-[13px] leading-3 transition-colors duration-300 max-lg:rounded-full max-lg:px-2.5 max-lg:py-1.5 lg:w-10 lg:text-[14px]",
                        on ? "text-brand max-lg:bg-brand max-lg:text-white" : "text-[#5a5e68] max-lg:bg-[#eef2ff] max-lg:text-brand",
                      )}
                    >
                      {pad(i + 1)}
                    </span>
                    <span className="flex-1 text-[15px] leading-[22px] font-medium text-[#111] lg:text-[16px] lg:leading-6">{q.question}</span>
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className={cn(
                        "size-[18px] shrink-0 text-brand transition-[opacity,transform] duration-300",
                        on ? "max-lg:rotate-90 lg:translate-x-0 lg:opacity-100" : "lg:-translate-x-1 lg:opacity-0",
                      )}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </button>
                  {/* phones: the notepad opens inside the chosen question's card */}
                  {on ? <div className="border-t border-[#e6ebf5] lg:hidden">{renderNote(true)}</div> : null}
                </li>
              );
            })}
          </ul>

          <div id={`${base}-note`} role="region" aria-live="polite" aria-labelledby={`${base}-q-${active}`} className="hidden lg:block" {...reveal("right", 150)}>
            {renderNote(false)}
          </div>
        </div>
      </div>
    </section>
  );
}
