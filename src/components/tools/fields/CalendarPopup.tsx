"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import { addDays, addMonths, monthWeeks, weekday } from "@/lib/tools/dateInput";

type View = "days" | "months" | "years";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const YEARS_SHOWN = 12;

const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });

/** Months moved by the arrow keys and by the previous / next buttons in the month and year views. */
const STEP = {
  days: { x: 0, y: 0, page: 1, unit: "month" },
  months: { x: 1, y: 3, page: 12, unit: "year" },
  years: { x: 12, y: 36, page: YEARS_SHOWN * 12, unit: `${YEARS_SHOWN} years` },
} as const;

const round = "grid size-10 place-items-center rounded-full text-ink-black transition hover:bg-[#e7eeff] hover:text-brand focus-visible:outline-2 focus-visible:outline-brand";

/** One month or year in the month and year views. */
function Tile({ text, chosen, isCursor, onClick }: { text: string; chosen: boolean; isCursor: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      tabIndex={isCursor ? 0 : -1}
      data-cursor={isCursor || undefined}
      aria-pressed={chosen}
      onClick={onClick}
      className={cn(
        "h-[52px] rounded-xl text-[15px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand",
        chosen ? "bg-brand text-white" : "text-ink-black hover:bg-[#e7eeff] hover:text-brand",
      )}
    >
      {text}
    </button>
  );
}

/** The calendar under a date field. Its title switches to months and years, so old dates are a few clicks away. */
export default function CalendarPopup({
  value,
  today,
  label,
  takeFocus,
  onPick,
}: {
  /** YYYY-MM-DD, or "" when nothing valid is chosen */
  value: string;
  today: string;
  label: string;
  /** move keyboard focus into the calendar when it opens */
  takeFocus: boolean;
  onPick: (iso: string) => void;
}) {
  const [view, setView] = useState<View>("days");
  const [cursor, setCursor] = useState(value || today);
  const grid = useRef<HTMLDivElement>(null);
  const focusCursor = useRef(takeFocus);

  useEffect(() => {
    if (focusCursor.current) grid.current?.querySelector<HTMLElement>("[data-cursor]")?.focus({ preventScroll: true });
    focusCursor.current = false;
  }, [cursor, view]);

  const move = (next: string) => {
    focusCursor.current = true;
    setCursor(next);
  };
  const zoomIn = (iso: string, next: View) => {
    focusCursor.current = true;
    setCursor(iso);
    setView(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const days = view === "days";
    const { x, y, page } = STEP[view];
    const next: Record<string, () => string> = {
      ArrowLeft: () => (days ? addDays(cursor, -1) : addMonths(cursor, -x)),
      ArrowRight: () => (days ? addDays(cursor, 1) : addMonths(cursor, x)),
      ArrowUp: () => (days ? addDays(cursor, -7) : addMonths(cursor, -y)),
      ArrowDown: () => (days ? addDays(cursor, 7) : addMonths(cursor, y)),
      PageUp: () => addMonths(cursor, e.shiftKey && days ? -12 : -page),
      PageDown: () => addMonths(cursor, e.shiftKey && days ? 12 : page),
      ...(days && {
        Home: () => addDays(cursor, -weekday(cursor)),
        End: () => addDays(cursor, 6 - weekday(cursor)),
      }),
    };
    if (!next[e.key]) return;
    e.preventDefault();
    move(next[e.key]());
  };

  const year = Number(cursor.slice(0, 4));
  const firstYear = Math.floor(year / YEARS_SHOWN) * YEARS_SHOWN;
  const title =
    view === "days" ? format(cursor, { month: "long", year: "numeric" }) : view === "months" ? String(year) : `${firstYear} to ${firstYear + YEARS_SHOWN - 1}`;
  const { page, unit } = STEP[view];

  return (
    <div role="dialog" aria-label={`Choose a date: ${label}`} className="rounded-2xl border border-[#e6e6e6] bg-white p-3 shadow-[0_16px_40px_-12px_rgb(15_23_42/0.18)]">
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => setView(view === "days" ? "months" : view === "months" ? "years" : "days")}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 font-heading text-[17px] font-semibold text-ink transition hover:bg-[#e7eeff] hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
        >
          <span aria-live="polite">{title}</span>
          <span className="sr-only">, {view === "years" ? "back to days" : `choose a ${view === "days" ? "month" : "year"}`}</span>
          <ChevronDownIcon className={cn("size-4 transition-transform", view === "years" && "rotate-180")} />
        </button>
        <div className="flex">
          <button type="button" aria-label={`Previous ${unit}`} onClick={() => setCursor(addMonths(cursor, -page))} className={round}>
            <ChevronDownIcon className="size-5 rotate-90" />
          </button>
          <button type="button" aria-label={`Next ${unit}`} onClick={() => setCursor(addMonths(cursor, page))} className={round}>
            <ChevronDownIcon className="size-5 -rotate-90" />
          </button>
        </div>
      </div>

      <div ref={grid} onKeyDown={onKeyDown} className="mt-2 h-[272px]">
        {view === "days" ? (
          <div role="grid" aria-label={title}>
            <div role="row" className="grid grid-cols-7 text-center text-[13px] leading-8 font-medium text-muted">
              {DAY_NAMES.map((d) => (
                <span key={d} role="columnheader" aria-label={d}>
                  {d.slice(0, 2)}
                </span>
              ))}
            </div>
            {monthWeeks(cursor).map((week) => (
              <div key={week[0]} role="row" className="grid grid-cols-7 justify-items-center">
                {week.map((iso) => {
                  const chosen = iso === value;
                  return (
                    <div key={iso} role="gridcell" aria-selected={chosen} className="grid h-10 place-items-center">
                      <button
                        type="button"
                        tabIndex={iso === cursor ? 0 : -1}
                        data-cursor={iso === cursor || undefined}
                        aria-label={format(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                        aria-current={iso === today ? "date" : undefined}
                        onClick={() => onPick(iso)}
                        className={cn(
                          "grid size-9 place-items-center rounded-full text-[15px] tabular-nums sm:size-10 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand",
                          chosen
                            ? "bg-brand font-semibold text-white"
                            : cn("hover:bg-[#e7eeff] hover:text-brand", iso.slice(0, 7) === cursor.slice(0, 7) ? "text-ink-black" : "text-[#6b7078]"),
                          iso === today && !chosen && "font-semibold text-brand ring-1 ring-brand/40 ring-inset",
                        )}
                      >
                        {Number(iso.slice(8))}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div role="group" aria-label={view === "months" ? `Months of ${year}` : "Years"} className="grid h-full grid-cols-3 content-around gap-2">
            {Array.from({ length: 12 }, (_, i) => {
              if (view === "months") {
                const iso = addMonths(cursor, i + 1 - Number(cursor.slice(5, 7)));
                return <Tile key={iso} text={format(iso, { month: "short" })} chosen={iso.slice(0, 7) === value.slice(0, 7)} isCursor={iso === cursor} onClick={() => zoomIn(iso, "days")} />;
              }
              const iso = addMonths(cursor, (firstYear + i - year) * 12);
              return <Tile key={iso} text={String(firstYear + i)} chosen={iso.slice(0, 4) === value.slice(0, 4)} isCursor={firstYear + i === year} onClick={() => zoomIn(iso, "months")} />;
            })}
          </div>
        )}
      </div>

      <div className="mt-2 border-t border-[#eceef2] pt-2">
        <button
          type="button"
          onClick={() => onPick(today)}
          className="min-h-10 rounded-full px-3 text-[15px] font-medium text-brand transition hover:bg-[#e7eeff] focus-visible:outline-2 focus-visible:outline-brand"
        >
          Today, {format(today, { day: "numeric", month: "short" })}
        </button>
      </div>
    </div>
  );
}
