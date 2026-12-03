"use client";

import { useId, useState } from "react";
import { MinusIcon, PlusIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import type { FaqItem } from "@/types/about";
import { reveal } from "@/components/common/helper";

/** Accordion: one answer open at a time, the first one open to start (as in the design). */
export default function FaqList({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        const panelId = `${base}-panel-${i}`;
        return (
          <li key={item.question} {...reveal("card", i * 120)} className="rounded-[18px] border border-[#eceef2] bg-white shadow-[0_8px_24px_rgb(17_24_60/0.05)]">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-6 px-5 py-[22px] text-left sm:px-6 sm:py-[22px]"
              >
                <span className="font-heading text-[16px] leading-[1.3] font-semibold text-[#111] sm:text-[18px]">{item.question}</span>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full transition-colors",
                    isOpen ? "bg-brand text-white" : "bg-[#eef2ff] text-brand",
                  )}
                >
                  {isOpen ? <MinusIcon /> : <PlusIcon />}
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              inert={!isOpen}
              className={cn("grid transition-[grid-template-rows] duration-300", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-[22px] text-[16px] leading-6 text-ink-black/80 sm:px-6 sm:text-[18px] sm:leading-[27px]">{item.answer}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
