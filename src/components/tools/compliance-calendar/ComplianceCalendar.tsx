"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon } from "@/components/common/Icons";
import { useToday } from "@/components/tools/fields/useToday";
import { formatDmy } from "@/lib/tools/dateInput";
import { getComplianceForMonth } from "@/lib/tools/dates";
import { readLocalJson, writeLocalJson } from "@/lib/tools/storage";
import type { ComplianceCategory, ComplianceDateEntry, ComplianceRule } from "@/types/tools";
import AddToCalendar from "./AddToCalendar";

const CATEGORIES: ComplianceCategory[] = ["GST", "TDS", "Income tax", "ROC", "PF/ESI", "Other"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const STORAGE_KEY = "fk_compliance_done_v1";

export default function ComplianceCalendar({
  staticDates,
  rules,
  fyStarts,
}: {
  staticDates: ComplianceDateEntry[];
  rules: ComplianceRule[];
  /** Financial years with yearly dates; other months would look complete while missing most deadlines */
  fyStarts: { first: number; last: number };
}) {
  // Months counted from year 0, so moving across a year needs no special case. null = not moved yet: this month
  const firstIndex = fyStarts.first * 12 + 3;
  const lastIndex = (fyStarts.last + 1) * 12 + 2;
  const [ty, tm] = useToday().split("-").map(Number);
  const [chosenIndex, setMonthIndex] = useState<number | null>(null);
  const monthIndex = Math.min(lastIndex, Math.max(firstIndex, chosenIndex ?? ty * 12 + tm - 1));
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  const detailsRef = useRef<HTMLElement>(null);
  const [view, setView] = useState<"list" | "grid">("list");
  const [selectedCats, setSelectedCats] = useState<Set<ComplianceCategory>>(new Set(CATEGORIES));
  const [appliesQuery, setAppliesQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<ComplianceDateEntry | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [doneIds, setDoneIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setDoneIds(readLocalJson<Record<string, boolean>>(STORAGE_KEY, {}));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const toggleDone = (id: string) => {
    setDoneIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeLocalJson(STORAGE_KEY, next);
      return next;
    });
  };

  const monthEntries = useMemo(() => {
    const all = getComplianceForMonth(staticDates, rules, year, month);
    const q = appliesQuery.trim().toLowerCase();
    return all.filter((e) => {
      if (!selectedCats.has(e.category)) return false;
      if (q && !`${e.title} ${e.form} ${e.appliesTo}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [staticDates, rules, year, month, selectedCats, appliesQuery]);

  const toggleCat = (cat: ComplianceCategory) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const shiftMonth = (delta: number) => {
    setMonthIndex(monthIndex + delta);
    setSelectedItem(null);
  };

  const openDetails = (item: ComplianceDateEntry) => {
    setSelectedItem(item);
    // On phones the details sit below the whole list, so bring them into view
    if (window.innerWidth < 1024) requestAnimationFrame(() => detailsRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  };

  // Calendar grid helpers
  const firstDayOfWeek = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=Sun
  const totalDaysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const entriesByDay = useMemo(() => {
    const map = new Map<number, ComplianceDateEntry[]>();
    for (const e of monthEntries) {
      const eff = e.extendedTo || e.dueDate;
      const day = Number(eff.slice(8, 10));
      const arr = map.get(day);
      if (arr) arr.push(e);
      else map.set(day, [e]);
    }
    return map;
  }, [monthEntries]);

  return (
    <div className="flex flex-col gap-6">
      {/* Controls bar */}
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.12)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-3">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={monthIndex <= firstIndex}
              className="min-h-[42px] rounded-full border border-[#e6e6e6] px-4 text-sm font-medium hover:border-brand disabled:opacity-40"
            >
              Prev
            </button>
            <h2 className="text-center font-heading text-lg font-semibold text-ink sm:min-w-[160px] sm:text-xl">
              {MONTH_NAMES[month - 1]} {year}
            </h2>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              disabled={monthIndex >= lastIndex}
              className="min-h-[42px] rounded-full border border-[#e6e6e6] px-4 text-sm font-medium hover:border-brand disabled:opacity-40"
            >
              Next
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full border border-[#e6e6e6] p-1">
              <button
                type="button"
                onClick={() => setView("list")}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  view === "list" ? "bg-brand text-white" : "text-ink-black"
                }`}
              >
                List View
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  view === "grid" ? "bg-brand text-white" : "text-ink-black"
                }`}
              >
                Month Grid
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAddOpen((v) => !v)}
              disabled={!monthEntries.length}
              aria-expanded={addOpen}
              aria-controls="add-to-calendar"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-brand px-4 text-sm font-medium text-white disabled:opacity-40"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9h16M8 3v3m8-3v3M12 12.5v5M9.5 15h5" />
                <rect x="4" y="5" width="16" height="16" rx="3" />
              </svg>
              <span>Add to Calendar</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-[#eceef2] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = selectedCats.has(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCat(cat)}
                  className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition ${
                    active ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6] bg-white text-muted"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <input
            type="search"
            value={appliesQuery}
            onChange={(e) => setAppliesQuery(e.target.value)}
            placeholder="Filter by form or applies-to..."
            aria-label="Filter compliance deadlines"
            className="h-10 w-full rounded-xl border border-[#e6e6e6] px-3.5 text-sm outline-none focus:border-brand sm:w-64"
          />
        </div>

        {addOpen && monthEntries.length ? (
          <AddToCalendar
            entries={monthEntries}
            monthLabel={`${MONTH_NAMES[month - 1]} ${year}`}
            fileName={`compliance-${year}-${String(month).padStart(2, "0")}.ics`}
          />
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        {view === "list" ? (
          <div className="flex flex-col gap-3">
            {monthEntries.length === 0 ? (
              <div className="rounded-3xl border border-[#e6e6e6] bg-white p-8 text-center text-muted">
                No compliance dates match the current filters for {MONTH_NAMES[month - 1]} {year}.
              </div>
            ) : (
              monthEntries.map((item) => {
                const effDate = item.extendedTo || item.dueDate;
                const isDone = Boolean(doneIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 transition sm:flex-row sm:items-center sm:p-5 ${
                      selectedItem?.id === item.id ? "border-brand ring-2 ring-brand/15" : "border-[#e6e6e6]"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="grid min-w-[64px] shrink-0 place-items-center rounded-2xl bg-[#e7eeff] px-3 py-2 text-center">
                        <span className="font-heading text-xl font-semibold text-brand">{effDate.slice(8, 10)}</span>
                        <span className="text-[11px] font-medium text-navy uppercase">{MONTH_NAMES[month - 1].slice(0, 3)}</span>
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-black">
                            {item.category}
                          </span>
                          <span className="text-xs font-medium text-muted">{item.form}</span>
                          {item.extendedTo ? (
                            <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400e]">
                              Extended from {formatDmy(item.dueDate)}
                            </span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => openDetails(item)}
                          className={`mt-1 text-left font-heading text-[17px] font-semibold hover:text-brand ${
                            isDone ? "text-muted line-through" : "text-ink"
                          }`}
                        >
                          {item.title}
                        </button>
                        <p className="text-xs text-muted">
                          {item.period} · {item.appliesTo}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDone(item.id)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                          isDone
                            ? "border-[#00703d] bg-[#e6f7ef] text-[#00703d]"
                            : "border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
                        }`}
                      >
                        <CheckIcon className="size-3.5" />
                        <span>{isDone ? "Done" : "Mark done"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDetails(item)}
                        className="min-h-[38px] rounded-full bg-canvas px-3.5 text-xs font-medium text-ink-black hover:bg-[#e7eeff] hover:text-brand"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-[#e6e6e6] bg-white p-4">
            <div className="grid min-w-[640px] grid-cols-7 gap-2 text-center text-xs font-semibold text-muted">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-2">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`pad-${i}`} className="min-h-[88px] rounded-xl bg-canvas/40" />
              ))}
              {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const items = entriesByDay.get(day) ?? [];
                return (
                  <div key={day} className="flex min-h-[88px] flex-col gap-1 rounded-xl border border-[#eceef2] p-1.5 text-left">
                    <span className="text-xs font-semibold text-ink-black">{day}</span>
                    {items.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => openDetails(it)}
                        className={`truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium ${
                          doneIds[it.id] ? "bg-[#e6f7ef] text-[#00703d] line-through" : "bg-[#e7eeff] text-brand"
                        }`}
                      >
                        {it.form}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <aside ref={detailsRef} className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.12)] sm:p-6">
          {selectedItem ? (
            <div className="flex flex-col gap-3">
              <span className="self-start rounded-full bg-[#e7eeff] px-3 py-1 text-xs font-semibold text-brand">
                {selectedItem.category} · {selectedItem.form}
              </span>
              <h3 className="font-heading text-xl font-semibold text-ink">{selectedItem.title}</h3>
              <dl className="flex flex-col gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">Due Date</dt>
                  <dd className="font-semibold text-ink-black">
                    {selectedItem.extendedTo ? (
                      <>
                        {formatDmy(selectedItem.extendedTo)}{" "}
                        <span className="text-xs font-normal text-muted line-through">({formatDmy(selectedItem.dueDate)})</span>
                      </>
                    ) : (
                      formatDmy(selectedItem.dueDate)
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Period</dt>
                  <dd className="text-ink-black">{selectedItem.period}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Applies To</dt>
                  <dd className="text-body">{selectedItem.appliesTo}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Notes</dt>
                  <dd className="text-body">{selectedItem.notes}</dd>
                </div>
              </dl>
              <a
                href={selectedItem.source}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex text-sm font-semibold text-brand-sky-text underline hover:text-brand"
              >
                Official Government Portal →
              </a>
            </div>
          ) : (
            <div className="text-sm leading-6 text-muted">
              <h3 className="font-heading text-lg font-semibold text-ink">Deadline Details</h3>
              <p className="mt-2">
                Click any compliance deadline in the calendar to view its form number, taxpayer applicability, extension notes, and official source link.
              </p>
              <p className="mt-3 text-xs">
                Note: &ldquo;Mark done&rdquo; checkboxes are saved locally in your browser only. Dates are shown as published and do not auto-shift on Sundays or holidays.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
