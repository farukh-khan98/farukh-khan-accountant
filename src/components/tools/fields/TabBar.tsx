"use client";

import { cn } from "@/components/common/helper";

interface TabBarProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  tabs: Array<{ value: T; label: string }>;
}

/** Pill tabs used to switch between the modes of one tool. */
export default function TabBar<T extends string>({
  label,
  value,
  onChange,
  tabs,
}: TabBarProps<T>) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "min-h-[44px] rounded-full px-5 text-sm font-medium transition",
            value === t.value
              ? "bg-brand text-white"
              : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
