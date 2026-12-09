"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/components/common/helper";

/**
 * YouTube's grey description box: a bold first line (date, level, topics), then the text cut to three lines with
 * "...more". Opening it shows everything (key points, transcript) and a "Show less" button. Short descriptions with
 * nothing more to show (`expandable` false) are shown whole, without the button.
 */
export default function VideoDescription({ meta, preview, children, moreLabel, lessLabel, expandable = true }: { meta: ReactNode; preview: ReactNode; children?: ReactNode; moreLabel: string; lessLabel: string; expandable?: boolean }) {
  const [toggled, setOpen] = useState(false);
  const open = toggled || !expandable;
  const id = useId();

  return (
    <div className={cn("rounded-xl bg-[#f2f2f2] p-3 text-[14px] leading-5 text-ink-black transition-colors sm:p-4", !open && "hover:bg-[#e5e5e5]")}>
      <div className="font-semibold">{meta}</div>
      <div id={id} className={cn("mt-1", !open && "line-clamp-3")}>
        {preview}
        {open ? children : null}
      </div>
      {expandable ? (
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="mt-1 font-semibold text-ink-black hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          {open ? lessLabel : moreLabel}
        </button>
      ) : null}
    </div>
  );
}
