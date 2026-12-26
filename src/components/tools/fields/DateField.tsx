"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/components/common/helper";
import { formatDmy, parseDmy } from "@/lib/tools/dateInput";
import CalendarPopup from "./CalendarPopup";
import { useToday } from "./useToday";

interface DateFieldProps {
  label: string;
  /** YYYY-MM-DD, or "" while the typed text is not a full date */
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  id?: string;
  className?: string;
}

const POPUP = { width: 320, height: 420 };

/** A date that can be typed as DD/MM/YYYY or picked from a calendar in the site's own style. */
export default function DateField({ label, value, onChange, hint, error, id: providedId, className }: DateFieldProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  const today = useToday();
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // The text being typed; null shows the chosen date.
  const [draft, setDraft] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ takeFocus: boolean; above: boolean; right: boolean } | null>(null);
  const [touch, setTouch] = useState(false);
  const open = popup !== null;

  useEffect(() => {
    if (!open) return;
    // Bring the whole calendar on screen when the field is near the bottom.
    panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setPopup(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const openCalendar = (takeFocus: boolean) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPopup({
      takeFocus,
      above: r.bottom + POPUP.height > window.innerHeight && r.top > POPUP.height,
      right: r.left + POPUP.width > document.documentElement.clientWidth - 8,
    });
  };

  const type = (text: string) => {
    setDraft(text);
    setPopup((p) => p && { ...p, takeFocus: false });
    onChange(parseDmy(text) ?? "");
  };

  const pick = (iso: string) => {
    setDraft(null);
    onChange(iso);
    setPopup(null);
    toggle.current?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={root}
      className={cn("flex min-w-0 flex-col gap-2", className)}
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setPopup(null);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.preventDefault();
        setPopup(null);
        toggle.current?.focus({ preventScroll: true });
      }}
    >
      <label htmlFor={id} className="text-[16px] leading-6 font-medium text-ink-black">
        {label}
      </label>
      <div ref={box} className="relative">
        <input
          id={id}
          type="text"
          // On phones the calendar opens instead of the keyboard, which would cover it.
          inputMode={touch ? "none" : "numeric"}
          autoComplete="off"
          placeholder="DD/MM/YYYY"
          maxLength={10}
          value={draft ?? formatDmy(value)}
          onChange={(e) => type(e.target.value)}
          onPointerDown={(e) => setTouch(e.pointerType === "touch")}
          onClick={() => openCalendar(false)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown") return;
            e.preventDefault();
            openCalendar(true);
          }}
          onBlur={() => {
            if (draft !== null && parseDmy(draft)) setDraft(null);
          }}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          className={cn(
            "h-[55px] w-full rounded-2xl border bg-white pr-14 pl-4 text-[16px] leading-6 text-ink-black outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20",
            error ? "border-[#f83434]" : open ? "border-brand" : "border-[#e6e6e6]",
          )}
        />
        <button
          ref={toggle}
          type="button"
          aria-label={`Open calendar: ${label}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? setPopup(null) : openCalendar(true))}
          className="absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-brand transition hover:bg-[#e7eeff] focus-visible:outline-2 focus-visible:outline-brand"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="5" width="17" height="16" rx="3" />
            <path d="M3.5 10h17M8 3v4m8-4v4" />
          </svg>
        </button>

        {popup ? (
          <div
            ref={panel}
            className={cn("absolute z-30 scroll-my-4 w-full min-w-[272px] sm:w-[320px]", popup.above ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]", popup.right ? "right-0" : "left-0")}
          >
            {/* a new key moves the calendar to the date as it is typed */}
            <CalendarPopup key={value} value={formatDmy(value) ? value : ""} today={today} label={label} takeFocus={popup.takeFocus} onPick={pick} />
          </div>
        ) : null}
      </div>
      {hint && !error ? (
        <p id={`${id}-note`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-note`} role="alert" className="text-sm text-[#f83434]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
