"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "@/components/common/Icons";
import Button from "@/components/common/Button";
import { cn, reveal } from "@/components/common/helper";
import type { InsightsPageData, PostSummary } from "@/types/insights";
import PostCard from "./PostCard";

type ListCopy = InsightsPageData["list"];

const norm = (s: string) => s.toLowerCase().trim();

/**
 * The article list: a search box, category filters, the cards (9 at first) and a "Load more" button that adds the next 9.
 * Searching or changing the filter starts again from the first 9.
 */
export default function PostBrowser({ posts, copy }: { posts: PostSummary[]; copy: ListCopy }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [shown, setShown] = useState(copy.pageSize);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  // the filter menu closes when you click elsewhere or press Escape
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const categories = useMemo(() => {
    const order = new Map<string, number>();
    posts.forEach((p) => p.category && order.set(p.category, Math.min(order.get(p.category) ?? Infinity, p.categoryOrder ?? 100)));
    return [...order.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  }, [posts]);
  const filtered = useMemo(() => {
    const q = norm(query);
    return posts.filter((p) => (!category || p.category === category) && (!q || norm(`${p.title} ${p.category} ${p.excerpt ?? ""}`).includes(q)));
  }, [posts, query, category]);

  const fresh = Boolean(query || category);
  const visible = filtered.slice(0, shown);
  const remaining = filtered.length - visible.length;

  if (!posts.length) return <p className="text-lead mx-auto max-w-[480px] text-center">{copy.emptyText}</p>;

  const pick = (value: string | null) => {
    setCategory(value);
    setShown(copy.pageSize);
    setOpen(false);
  };
  const option = (label: string, value: string | null) => (
    <li key={label}>
      <button
        type="button"
        aria-pressed={category === value}
        onClick={() => pick(value)}
        className={cn(
          "flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-[16px] leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-brand",
          category === value ? "bg-brand text-white" : "text-ink-black hover:bg-[#eef3ff]",
        )}
      >
        {label}
      </button>
    </li>
  );

  return (
    <div>
      {/* Figma: one long search pill with a round blue search button, and a "Filter" pill (icon, label, divider, chevron) beside it */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:gap-[11px]">
        <div className="relative flex h-[56px] min-w-0 flex-1 items-center rounded-full border border-[#e6e6e6] bg-white pr-[5px] pl-6 shadow-[0_10px_24px_-16px_rgb(17_24_60/0.25)] focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 lg:h-[66px] lg:pl-[28px]">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(copy.pageSize);
            }}
            aria-label={copy.searchLabel}
            placeholder={copy.searchPlaceholder}
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink-black outline-none placeholder:text-[#7a7a7a] [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            aria-label={copy.searchLabel}
            onClick={() => document.getElementById("articles-list")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="grid size-[46px] shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#1b6bff,#0a4de6)] text-white shadow-[0_6px_14px_rgb(18_86_255/0.35)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:size-[56px]"
          >
            <SearchIcon className="size-6 lg:size-7" strokeWidth={2.2} />
          </button>
        </div>

        <div ref={menu} className="relative shrink-0">
          <div className="flex h-[56px] items-center overflow-hidden rounded-full border border-[#e6e6e6] bg-white shadow-[0_10px_24px_-16px_rgb(17_24_60/0.25)] lg:h-[66px]">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-haspopup="true"
              aria-expanded={open}
              className="flex h-full items-center gap-2.5 pr-4 pl-5 text-[18px] leading-[27px] text-ink-black focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand lg:pr-[22px] lg:pl-[22px]"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-6 text-brand" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M3 6h18M6.5 12h11M10 18h4" />
              </svg>
              <span className="max-w-[120px] truncate">{category ?? copy.filterLabel}</span>
            </button>
            <span aria-hidden className="h-full w-px bg-[#e6e6e6]" />
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => setOpen((o) => !o)}
              className="grid h-full w-[52px] place-items-center text-ink-black lg:w-[54px]"
            >
              <svg viewBox="0 0 24 24" className={cn("size-[22px] transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
          {open ? (
            <ul role="group" aria-label={copy.filterLabel} className="absolute top-[calc(100%+8px)] right-0 z-20 w-[260px] animate-[fk-note-in_0.25s_ease-out] rounded-2xl border border-[#e6e6e6] bg-white p-2 shadow-[0_24px_40px_-16px_rgb(17_24_60/0.3)] motion-reduce:animate-none">
              {option(copy.allLabel, null)}
              {categories.map((c) => option(c, c))}
            </ul>
          ) : null}
        </div>
      </div>

      <div id="articles-list" className="mt-10 scroll-mt-28 lg:mt-[44px]">
        <h2 className="sr-only">Articles</h2>
        <p role="status" aria-live="polite" className="sr-only">
          {filtered.length} / {posts.length}
        </p>
        {visible.length ? (
          <ul className="grid grid-cols-1 justify-center gap-6 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,350px))]">
            {visible.map((p, i) => (
              // the first batch fades in on scroll; cards added later (or after a search) use a plain CSS entrance
              <li key={p.slug} {...(i < copy.pageSize && !fresh ? reveal("card", (i % 3) * 120) : {})} className={i < copy.pageSize && !fresh ? undefined : "animate-[fk-note-in_0.5s_cubic-bezier(0.16,1,0.3,1)] motion-reduce:animate-none"}>
                <PostCard post={p} readMoreLabel={copy.readMoreLabel} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lead mx-auto max-w-[520px] py-10 text-center">{copy.noResultsText}</p>
        )}
      </div>

      {remaining > 0 ? (
        <div className="mt-12 flex justify-center lg:mt-[56px]">
          <Button type="button" size="md" onClick={() => setShown((n) => n + copy.pageSize)} aria-label={`${copy.loadMoreLabel} (${remaining})`}>
            {copy.loadMoreLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
