"use client";

import { useId } from "react";
import { cn } from "@/components/common/helper";

export interface RadioCardOption<T extends string = string> {
  value: T;
  label: string;
  sublabel?: string;
}

interface RadioCardsProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: RadioCardOption<T>[];
  columns?: 2 | 3 | 4;
  className?: string;
}

export default function RadioCards<T extends string>({
  label,
  value,
  onChange,
  options,
  columns = 2,
  className,
}: RadioCardsProps<T>) {
  const groupName = useId();
  const gridCls =
    columns === 4 ? "grid-cols-2 sm:grid-cols-4" : columns === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2";

  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2", className)}>
      <legend className="mb-1 text-[16px] leading-6 font-medium text-ink-black">{label}</legend>
      <div className={cn("grid gap-2.5", gridCls)}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <label
              key={opt.value}
              className={cn(
                "flex min-h-[48px] cursor-pointer flex-col justify-center rounded-2xl border px-4 py-2.5 transition focus-within:ring-2 focus-within:ring-brand/20",
                selected
                  ? "border-brand bg-[#e7eeff]/70 text-ink-black shadow-[0_4px_12px_rgb(18_86_255/0.08)]"
                  : "border-[#e6e6e6] bg-white text-body hover:border-[#cfd6e6]",
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span className={cn("text-[15px] leading-5 font-medium", selected && "text-brand")}>{opt.label}</span>
              {opt.sublabel ? <span className="mt-0.5 text-xs text-muted">{opt.sublabel}</span> : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
