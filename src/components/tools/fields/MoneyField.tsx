"use client";

import { useId, useState } from "react";
import { cn } from "@/components/common/helper";
import { formatIndianInputString, parseMoney } from "@/lib/tools/money";

interface MoneyFieldProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  hint?: string;
  error?: string;
  id?: string;
  className?: string;
}

export default function MoneyField({
  label,
  value,
  onChange,
  placeholder = "0.00",
  min = 0,
  max,
  hint,
  error,
  id: providedId,
  className,
}: MoneyFieldProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const externalText = value !== null && value !== undefined ? formatIndianInputString(String(value)) : "";
  const displayText = focused ? draft : externalText;

  const handleFocus = () => {
    setDraft(externalText);
    setFocused(true);
  };

  const handleBlur = () => {
    setFocused(false);
    setLocalError(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw.trim()) {
      setDraft("");
      setLocalError(null);
      onChange(null);
      return;
    }

    if (raw.includes("-")) {
      setLocalError("Negative amounts are not allowed.");
      return;
    }

    const formatted = formatIndianInputString(raw);
    setDraft(formatted);
    const parsed = parseMoney(formatted);

    if (parsed === null) {
      setLocalError("Enter a valid numeric amount.");
      onChange(null);
      return;
    }
    if (min !== undefined && parsed < min) {
      setLocalError(`Amount must be at least ₹${min.toLocaleString("en-IN")}.`);
      onChange(null);
      return;
    }
    if (max !== undefined && parsed > max) {
      setLocalError(`Amount cannot exceed ₹${max.toLocaleString("en-IN")}.`);
      onChange(null);
      return;
    }

    setLocalError(null);
    onChange(parsed);
  };

  const activeError = error ?? localError;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[16px] leading-6 font-medium text-ink-black">
        {label}
      </label>
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[16px] font-medium text-muted">
          ₹
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={displayText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleChange}
          placeholder={placeholder}
          aria-invalid={Boolean(activeError) || undefined}
          className={cn(
            "h-[55px] w-full rounded-2xl border bg-white pr-4 pl-9 text-[16px] leading-6 text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20",
            activeError ? "border-[#f83434]" : "border-[#e6e6e6]",
          )}
        />
      </div>
      {hint && !activeError ? <p className="text-xs text-muted">{hint}</p> : null}
      {activeError ? (
        <p role="alert" className="text-sm text-[#f83434]">
          {activeError}
        </p>
      ) : null}
    </div>
  );
}
