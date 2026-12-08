"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BlogArrowLeftIcon, BlogArrowRightIcon, SliderArrowLeftIcon, SliderArrowRightIcon } from "./Icons";
import { cn } from "./helper";

interface ScrollSliderProps {
  /** Cards. The highlighted one's wrapper gets `data-active="true"`; style it with `group-data-[active=true]:`.
   *  Cards to its left get `data-before="true"`. */
  children: ReactNode[];
  /** Which visible card is highlighted: the first, or the middle one. */
  highlight?: "first" | "center";
  className?: string;
  trackClassName?: string;
  /** Arrow placement: below the track (services) or at the sides (blog). */
  arrows?: "bottom-left" | "sides";
}

/** Horizontal scroll-snap track with arrow controls and an "active card" signal. */
export default function ScrollSlider({
  children,
  highlight = "first",
  className,
  trackClassName,
  arrows = "bottom-left",
}: ScrollSliderProps) {
  const track = useRef<HTMLDivElement>(null);
  const pending = useRef<number | null>(null);
  const pendingTimer = useRef<number | undefined>(undefined);
  const lastLeft = useRef(0);
  const [active, setActive] = useState(highlight === "center" ? 1 : 0);
  const [edge, setEdge] = useState({ start: true, end: false, scrollable: true });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    if (!cards.length) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const left = el.scrollLeft;
    const viewW = el.clientWidth - pad * 2;
    // Going back, the card sliding into view takes over at once rather than after it has arrived, so a card that was
    // hidden as "passed" shows again without a wait.
    const back = highlight === "first" && left < lastLeft.current;
    lastLeft.current = left;
    const first = back
      ? cards.findLastIndex((c) => c.offsetLeft - pad <= left + 8)
      : cards.findIndex((c) => c.offsetLeft - pad >= left - 8);
    const firstIdx = first === -1 ? (back ? 0 : cards.length - 1) : first;
    const cw = cards[0].offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
    const visible = Math.max(1, Math.floor((viewW + 8) / cw));
    const idx = highlight === "center" ? Math.min(cards.length - 1, firstIdx + Math.floor(visible / 2)) : firstIdx;
    setActive(idx);
    setEdge({ start: left <= 4, end: left + el.clientWidth >= el.scrollWidth - 4, scrollable: el.scrollWidth > el.clientWidth + 4 });
  }, [highlight]);

  /**
   * With the first card highlighted, adds just enough room after the last card for the final step to stop with a card
   * exactly in the first spot, instead of leaving one half cut off at the left.
   */
  const alignEnd = useCallback(() => {
    const el = track.current;
    if (!el || highlight !== "first") return;
    const cards = Array.from(el.children) as HTMLElement[];
    const last = cards.at(-1);
    if (!last) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const max = el.scrollWidth - (parseFloat(last.style.marginRight) || 0) - el.clientWidth;
    const stop = max > 0 ? cards.map((c) => c.offsetLeft - pad).find((x) => x >= max - 1) : undefined;
    const room = stop === undefined ? "" : `${Math.max(0, stop - max)}px`;
    if (last.style.marginRight !== room) last.style.marginRight = room;
  }, [highlight]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // also runs when the track first gets a size (its section may not be laid out until scrolled near)
    const observer = new ResizeObserver(() => {
      alignEnd();
      update();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [alignEnd, update]);

  /** Moves exactly one card: finds the first (partially) visible card and scrolls to its neighbour. */
  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    if (!cards.length) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const left = el.scrollLeft;
    let current = cards.findIndex((c) => c.offsetLeft - pad >= left - 8);
    if (current === -1) current = cards.length - 1;
    // While a smooth scroll is still running, keep counting from where it is heading.
    const base = pending.current ?? current;
    const target = Math.min(cards.length - 1, Math.max(0, base + dir));
    pending.current = target;
    window.clearTimeout(pendingTimer.current);
    pendingTimer.current = window.setTimeout(() => (pending.current = null), 900);
    el.scrollTo({ left: Math.max(0, cards[target].offsetLeft - pad), behavior: "smooth" });
  };

  const arrowBtn = (dir: 1 | -1, primary: boolean, disabled: boolean) => {
    const sides = arrows === "sides";
    return (
      <button
        type="button"
        onClick={() => scrollBy(dir)}
        disabled={disabled}
        aria-label={dir === 1 ? "Next" : "Previous"}
        data-magnetic={disabled ? undefined : ""}
        className={cn(
          "grid shrink-0 place-items-center transition",
          sides
            ? cn(
                "size-[47px] rounded-full",
                // available → blue with white arrow; nothing more that way → grey with navy arrow, disabled
                disabled
                  ? "cursor-not-allowed bg-[#e6e6e6] text-navy"
                  : "bg-brand text-white shadow-[0_10px_24px_rgb(18_86_255/0.45)] hover:brightness-110",
              )
            : cn("h-6 w-[46.5px] justify-center", disabled ? "cursor-not-allowed text-[#b3b3b3]" : "text-navy hover:opacity-70"),
        )}
      >
        {sides ? (
          dir === 1 ? <BlogArrowRightIcon /> : <BlogArrowLeftIcon />
        ) : dir === 1 ? (
          <SliderArrowRightIcon />
        ) : (
          <SliderArrowLeftIcon />
        )}
      </button>
    );
  };

  return (
    <div className={cn("relative", className)}>
      <div
        ref={track}
        onScroll={update}
        className={cn(
          "relative flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          trackClassName,
        )}
      >
        {children.map((child, i) => (
          <div key={i} data-active={i === active} data-before={i < active} className="group flex shrink-0 snap-start">
            {child}
          </div>
        ))}
      </div>

      {arrows === "sides" ? (
        <>
          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 hidden items-center justify-between xl:flex">
            <span className="pointer-events-auto -ml-[70px]">{arrowBtn(-1, false, edge.start)}</span>
            <span className="pointer-events-auto -mr-[70px]">{arrowBtn(1, true, edge.end)}</span>
          </div>
          <div className="-mt-4 flex justify-center gap-3 xl:hidden">
            {arrowBtn(-1, false, edge.start)}
            {arrowBtn(1, true, edge.end)}
          </div>
        </>
      ) : (
        <div className="relative z-10 -mt-6 flex items-center gap-2.5 pl-8">
          {arrowBtn(-1, false, edge.start)}
          {arrowBtn(1, true, edge.end)}
        </div>
      )}
    </div>
  );
}
