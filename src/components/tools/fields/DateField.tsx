"use client";

import { useId } from "react";
import { cn } from "@/components/common/helper";

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  id?: string;
  className?: string;
}

export default function DateField({ label, value, onChange, hint, error, id: providedId, className }: DateFieldProps) {
  const autoId = useId();
  const id = providedId ?? autoId;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[16px] leading-6 font-medium text-ink-black">
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          "h-[55px] w-full rounded-2xl border bg-white px-4 text-[16px] leading-6 text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20",
          error ? "border-[#f83434]" : "border-[#e6e6e6]",
        )}
      />
      {hint && !error ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-[#f83434]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
