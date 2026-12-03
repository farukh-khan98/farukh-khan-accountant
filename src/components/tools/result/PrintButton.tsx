"use client";

import { PrinterIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";

interface PrintButtonProps {
  label?: string;
  className?: string;
}

export default function PrintButton({ label = "Print / Save as PDF", className }: PrintButtonProps) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={cn(
        "print-hide inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#e6e6e6] bg-white px-4 text-[14px] font-medium text-ink-black transition hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        className,
      )}
    >
      <PrinterIcon />
      <span>{label}</span>
    </button>
  );
}
