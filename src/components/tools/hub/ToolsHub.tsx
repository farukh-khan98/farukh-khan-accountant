"use client";

import { useMemo, useState } from "react";
import SectionHeading from "@/components/common/SectionHeading";
import { SearchIcon } from "@/components/common/Icons";
import { cn, reveal } from "@/components/common/helper";
import type { ToolDoc, ToolGroup } from "@/types/tools";
import HubToolCard from "./HubToolCard";

/** Splits n cards into rows of at most `max`, as evenly as possible, so a card is never left alone (5 → 3 + 2). */
function rowSizes(n: number, max: number): number[] {
  const rows = Math.ceil(n / max);
  const sizes = Array.from({ length: rows }, (_, i) => Math.floor(n / rows) + (i < n % rows ? 1 : 0));
  return sizes.flatMap((size) => Array<number>(size).fill(size));
}
// cards in a row of 1 to 4 share the 12 columns equally (written out so Tailwind can see the class names)
const LG_SPAN = ["", "lg:col-span-12", "lg:col-span-6", "lg:col-span-4", "lg:col-span-3"];
const XL_SPAN = ["", "xl:col-span-12", "xl:col-span-6", "xl:col-span-4", "xl:col-span-3"];

interface ToolsHubProps {
  groups: ToolGroup[];
  tools: ToolDoc[];
}

export default function ToolsHub({ groups, tools }: ToolsHubProps) {
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");

  const toolMap = useMemo(() => new Map(tools.map((t) => [t.slug, t])), [tools]);
  // after the first search or filter, results use a CSS entrance (the scroll reveal only knows what was there on load)
  const [touched, setTouched] = useState(false);
  const q = query.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return groups
      .filter((g) => activeGroup === "all" || g.title === activeGroup)
      .map((g) => {
        const items = g.toolSlugs
          .map((slug) => toolMap.get(slug))
          .filter((t): t is ToolDoc => Boolean(t && t.status !== "hidden"))
          .filter((t) => {
            if (!q) return true;
            return (
              t.title.toLowerCase().includes(q) ||
              t.shortDescription.toLowerCase().includes(q) ||
              t.slug.toLowerCase().includes(q)
            );
          });
        return { ...g, items };
      })
      .filter((g) => g.items.length > 0);
  }, [groups, activeGroup, toolMap, q]);

  const pill = (value: string, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={activeGroup === value}
      onClick={(e) => {
        setActiveGroup(value);
        setTouched(true);
        // on phones the row scrolls sideways: bring the chosen pill to the middle
        const bar = e.currentTarget.parentElement;
        bar?.scrollTo({ left: e.currentTarget.offsetLeft - (bar.clientWidth - e.currentTarget.offsetWidth) / 2, behavior: "smooth" });
      }}
      className={cn(
        "h-10 shrink-0 rounded-full border px-4 text-[15px] leading-5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand xl:px-[18px]",
        activeGroup === value ? "border-brand bg-brand text-white" : "border-[#e6e6e6] bg-white text-ink-black hover:border-brand hover:text-brand",
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col">
      {/* Figma: one long search pill, then the category pills in their own rounded bar (1140 wide) */}
      <div {...reveal("up")} className="relative mx-auto w-full max-w-[1140px]">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-5 size-5 lg:left-7 lg:size-6 -translate-y-1/2 text-ink-black" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setTouched(true);
          }}
          placeholder="Search here..."
          aria-label="Search free accounting tools"
          className="h-[54px] w-full rounded-full border border-[#e6e6e6] bg-white pr-5 pl-[52px] text-[16px] lg:pl-[64px] lg:text-[18px] text-ink-black shadow-[0_12px_28px_-20px_rgb(15_23_42/0.25)] outline-none placeholder:text-[#7a7a7a] focus:border-brand focus:ring-2 focus:ring-brand/20 lg:h-[66px] [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      {/* one row that swipes sideways on phones and tablets; spread across the bar on large screens */}
      <div
        role="group"
        aria-label="Filter tool categories"
        {...reveal("up", 120)}
        className="relative mx-auto mt-4 flex w-full max-w-[1140px] snap-x items-center gap-2 overflow-x-auto scroll-px-3 rounded-full border border-[#eef0f5] bg-white px-3 py-2 shadow-[0_18px_34px_-20px_rgb(17_24_60/0.25)] [scrollbar-width:none] lg:mt-[30px] lg:scroll-px-2.5 lg:p-2.5 xl:justify-between [&::-webkit-scrollbar]:hidden [&>button]:snap-start"
      >
        {pill("all", `All (${tools.filter((t) => !t.slug.includes("/")).length})`)}
        {groups.map((g) => pill(g.title, g.title))}
      </div>

      {visibleGroups.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[#e6e6e6] bg-white p-10 text-center">
          <p className="text-h4 text-ink">No matching tools found</p>
          <p className="mt-2 text-body">Try searching for GST, TDS, Income Tax, Tally, Excel, or Invoice.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveGroup("all");
            }}
            className="mt-4 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-white"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="mt-10 flex flex-col gap-14">
          {visibleGroups.map((group) => {
            // Figma: "Excel, Bank &" in bold, "Tally Automation" in italic
            const cut = group.title.lastIndexOf("& ");
            const lead = cut > 0 ? group.title.slice(0, cut + 1) : group.title;
            const accent = cut > 0 ? group.title.slice(cut + 2) : "";
            return (
              <section key={group.title} aria-labelledby={`group-${group.title}`}>
                <div className="mx-auto mb-8 max-w-[760px] text-center lg:mb-[44px]">
                  <div id={`group-${group.title}`}>
                    <SectionHeading heading={{ lead, accent }} className="!text-[30px] !leading-[38px] lg:!text-[52px] lg:!leading-[62px]" />
                  </div>
                  <p {...reveal("up", 200)} className="mt-2 text-[15px] leading-6 text-[#555] lg:text-[18px] lg:leading-[27px]">{group.description}</p>
                </div>
                {(() => {
                  const n = group.items.length;
                  const lg = rowSizes(n, 3);
                  const xl = rowSizes(n, 4);
                  return (
                    // one or two results (a search) keep a card's natural width; three or more fill the row edge to edge
                    <div className={cn("mx-auto grid grid-cols-12 gap-4 lg:gap-6", n === 1 ? "max-w-[400px]" : n === 2 ? "max-w-[820px]" : "max-w-[1240px]")}>
                      {group.items.map((tool, i) => (
                        <HubToolCard
                          key={`${tool.slug}-${touched ? activeGroup : "load"}`}
                          tool={tool}
                          index={i % 4}
                          animate={touched ? "css" : "scroll"}
                          className={cn(
                            "col-span-12 sm:col-span-6",
                            n % 2 === 1 && i === n - 1 && "sm:col-span-12",
                            n === 1 ? "lg:col-span-12" : n === 2 ? "lg:col-span-6" : cn(LG_SPAN[lg[i]], XL_SPAN[xl[i]]),
                          )}
                        />
                      ))}
                    </div>
                  );
                })()}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
