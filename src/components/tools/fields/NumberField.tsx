"use client";

import { useId, useState } from "react";
import { cn } from "@/components/common/helper";
import { limitError } from "@/lib/tools/limits";

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Whole numbers only */
  integer?: boolean;
  step?: number;
  suffix?: string;
  hint?: string;
  error?: string;
  id?: string;
  className?: string;
}

export default function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  integer,
  step = 1,
  suffix,
  hint,
  error: customError,
  id: providedId,
  className,
}: NumberFieldProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  // What is being typed, so an emptied box stays empty instead of turning into "0" and then "018"
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft !== null && Number(draft) === value ? draft : Number.isFinite(value) ? value : "";
  const error = customError ?? limitError(value, { min, max, integer });

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[16px] leading-6 font-medium text-ink-black">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={shown}
          onChange={(e) => {
            setDraft(e.target.value);
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          onFocus={() => value === 0 && setDraft("")}
          onBlur={() => setDraft(null)}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "h-[55px] w-full rounded-2xl border bg-white px-4 text-[16px] leading-6 text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20",
            suffix && "pr-11",
            error ? "border-[#f83434]" : "border-[#e6e6e6]",
          )}
        />
        {suffix ? (
          <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[15px] font-medium text-muted">
            {suffix}
          </span>
        ) : null}
      </div>
      {hint && !error ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-[#f83434]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
