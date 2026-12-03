"use client";

import { useMemo, useState } from "react";
import { SearchIcon } from "@/components/common/Icons";
import type { ToolDoc, ToolGroup } from "@/types/tools";
import ToolCard from "./ToolCard";

interface ToolsHubProps {
  groups: ToolGroup[];
  tools: ToolDoc[];
}

export default function ToolsHub({ groups, tools }: ToolsHubProps) {
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");

  const toolMap = useMemo(() => new Map(tools.map((t) => [t.slug, t])), [tools]);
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

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 rounded-3xl border border-[#e6e6e6] bg-white p-4 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.12)] xl:flex-row xl:items-center xl:justify-between sm:p-5">
        <div className="relative min-w-0 flex-1 xl:max-w-[420px]">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (GST, TDS, Tally, GSTR-2B, invoice, depreciation...)"
            aria-label="Search free accounting tools"
            className="h-[48px] w-full rounded-2xl border border-[#e6e6e6] bg-canvas/50 pr-4 pl-11 text-[15px] text-ink-black outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter tool categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeGroup === "all"}
            onClick={() => setActiveGroup("all")}
            className={`min-h-[40px] rounded-full px-4 text-sm font-medium transition ${
              activeGroup === "all" ? "bg-brand text-white" : "bg-canvas text-ink-black hover:bg-[#e7eeff]"
            }`}
          >
            All ({tools.filter((t) => !t.slug.includes("/")).length})
          </button>
          {groups.map((g) => (
            <button
              key={g.title}
              type="button"
              role="tab"
              aria-selected={activeGroup === g.title}
              onClick={() => setActiveGroup(g.title)}
              className={`min-h-[40px] rounded-full px-4 text-sm font-medium transition ${
                activeGroup === g.title ? "bg-brand text-white" : "bg-canvas text-ink-black hover:bg-[#e7eeff]"
              }`}
            >
              {g.title}
            </button>
          ))}
        </div>
      </div>

      {visibleGroups.length === 0 ? (
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-10 text-center">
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
        <div className="flex flex-col gap-12">
          {visibleGroups.map((group) => (
            <section key={group.title} aria-labelledby={`group-${group.title}`}>
              <div className="mb-5">
                <h2 id={`group-${group.title}`} className="font-heading text-[26px] leading-[1.2] font-semibold text-ink">
                  {group.title}
                </h2>
                <p className="mt-1 text-[16px] text-body">{group.description}</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((tool, i) => (
                  <ToolCard key={tool.slug} tool={tool} index={i} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
