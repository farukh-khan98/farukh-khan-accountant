"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Modal } from "./overlay";
import { cx } from "./ui";

/* ------------------------------------------------------------------------------------------------
 * Themed replacements for the browser's own <select> and <input type="datetime-local">.
 * ---------------------------------------------------------------------------------------------- */

const triggerClass =
  "flex w-full items-center gap-3 rounded-2xl border border-black/12 bg-white px-4 py-2.5 text-left text-[15px] text-ink outline-none transition focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15 hover:border-black/25 disabled:bg-black/5";

function Chevron({ open }: { open?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={cx("shrink-0 text-muted transition", open && "rotate-180")} aria-hidden>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/* ---------------------------------------- Select ---------------------------------------- */

export interface Option<T extends string | number> {
  value: T;
  label: string;
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function pick(i: number) {
    onChange(options[i].value);
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setActive(Math.max(0, options.findIndex((o) => o.value === value)));
        return setOpen(true);
      }
      setActive((a) => Math.min(options.length - 1, Math.max(0, a + (e.key === "ArrowDown" ? 1 : -1))));
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      pick(active);
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        onClick={() => {
          setActive(Math.max(0, options.findIndex((o) => o.value === value)));
          setOpen((o) => !o);
        }}
        onKeyDown={onKey}
        className={triggerClass}
      >
        <span className="flex-1 truncate">{selected?.label ?? "Choose…"}</span>
        <Chevron open={open} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="fk-no-scrollbar absolute z-40 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-black/8 bg-white p-1.5 shadow-[0_18px_50px_rgb(18_86_255/0.18)]"
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onPointerEnter={() => setActive(i)}
              onClick={() => pick(i)}
              className={cx(
                "flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px]",
                i === active && "bg-brand/8",
                o.value === value ? "font-semibold text-brand" : "text-ink",
              )}
            >
              {o.label}
              {o.value === value && <span aria-hidden>✓</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------- DateTimePicker ------------------------------------ */

const pad = (n: number) => String(n).padStart(2, "0");
const toValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parse = (v: string): Date | null => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const WEEK = ["S", "M", "T", "W", "T", "F", "S"];

export function formatPicked(v: string): string {
  const d = parse(v);
  return d ? d.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
}

/** Value is "YYYY-MM-DDTHH:mm" in the browser's time zone (same as <input type="datetime-local">). */
export function DateTimePicker({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = parse(value);
  const [view, setView] = useState(() => new Date((current ?? new Date()).getFullYear(), (current ?? new Date()).getMonth(), 1));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const today = new Date();
  const base = current ?? new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 10, 0);
  const hour24 = base.getHours();
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const isPm = hour24 >= 12;

  function set(patch: { date?: Date; hour12?: number; minute?: number; pm?: boolean }) {
    const d = new Date(base);
    if (patch.date) d.setFullYear(patch.date.getFullYear(), patch.date.getMonth(), patch.date.getDate());
    const pm = patch.pm ?? isPm;
    const h = patch.hour12 ?? hour12;
    d.setHours((h % 12) + (pm ? 12 : 0), patch.minute ?? base.getMinutes(), 0, 0);
    // Never allow a time that has already passed: move to the next free 5-minute slot instead.
    const nowMs = new Date().getTime();
    if (d.getTime() <= nowMs) d.setTime(Math.ceil((nowMs + 1) / 300000) * 300000);
    onChange(toValue(d));
  }

  // On the chosen day, which hours, minutes and halves of the day are already in the past.
  const at = (h: number, m: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0).getTime() <= today.getTime();
  const hourPast = (h: number) => at((h % 12) + (isPm ? 12 : 0), 55);
  const minutePast = (m: number) => at(hour24, m);
  const amPast = at(11, 55);
  const pmPast = at(23, 55);

  // Calendar cells for the viewed month (leading blanks so day 1 sits under its weekday).
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array<null>(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))];
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayFull = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 55).getTime() <= today.getTime();
  const canGoBack = view > new Date(today.getFullYear(), today.getMonth(), 1);

  const chip = (on: boolean) =>
    cx("rounded-xl py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-canvas", on ? "bg-brand text-white shadow-btn" : "bg-canvas text-ink hover:bg-brand/10");

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setView(new Date(base.getFullYear(), base.getMonth(), 1));
          setOpen(true);
        }}
        className={triggerClass}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-brand" aria-hidden>
          <rect x="3" y="4" width="18" height="17" rx="3" />
          <path d="M8 2v4M16 2v4M3 10h18" />
        </svg>
        <span className={cx("flex-1 truncate", !current && "text-muted/70")}>{current ? formatPicked(value) : "Pick date and time"}</span>
        <Chevron open={open} />
      </button>

      {open && (
        <Modal onClose={() => setOpen(false)} label={label} layer="z-[80]" panelClassName="max-w-sm p-5">
          <div>
            <div className="flex items-center justify-between">
              <p className="font-heading text-lg font-semibold text-ink-black">{view.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
              <div className="flex gap-1.5">
                <button type="button" aria-label="Previous month" disabled={!canGoBack} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid size-9 place-items-center rounded-full bg-canvas hover:bg-brand/10 disabled:opacity-30">
                  ‹
                </button>
                <button type="button" aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid size-9 place-items-center rounded-full bg-canvas hover:bg-brand/10">
                  ›
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted">
              {WEEK.map((w, i) => (
                <span key={i} className="py-1">
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1" role="grid">
              {cells.map((d, i) =>
                d ? (
                  <button
                    key={i}
                    type="button"
                    disabled={d < startOfToday || (sameDay(d, today) && todayFull)}
                    onClick={() => set({ date: d })}
                    aria-pressed={current ? sameDay(d, current) : false}
                    className={cx(
                      "aspect-square rounded-full text-sm transition disabled:text-black/20",
                      current && sameDay(d, current) ? "bg-brand font-semibold text-white shadow-btn" : "hover:bg-brand/10",
                      sameDay(d, today) && !(current && sameDay(d, current)) && "font-semibold text-brand ring-1 ring-brand/40",
                    )}
                  >
                    {d.getDate()}
                  </button>
                ) : (
                  <span key={i} />
                ),
              )}
            </div>

            <div className="mt-5 space-y-3 border-t border-black/8 pt-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">Hour</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <button key={h} type="button" disabled={hourPast(h)} onClick={() => set({ hour12: h })} className={chip(current !== null && h === hour12)}>
                      {h}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">Minute</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => (
                    <button key={m} type="button" disabled={minutePast(m)} onClick={() => set({ minute: m })} className={chip(current !== null && m === base.getMinutes())}>
                      {pad(m)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" disabled={amPast} onClick={() => set({ pm: false })} className={chip(current !== null && !isPm)}>
                  AM
                </button>
                <button type="button" disabled={pmPast} onClick={() => set({ pm: true })} className={chip(current !== null && isPm)}>
                  PM
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <p className="min-w-0 flex-1 text-sm text-muted">{current ? formatPicked(value) : "Choose a day, then a time."}</p>
              <button type="button" onClick={() => setOpen(false)} disabled={!current} className="btn-primary-shadow relative isolate overflow-hidden rounded-full bg-brand px-6 py-2.5 font-medium text-white disabled:opacity-50">
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
