"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";

interface CopyButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export default function CopyButton({ text, label = "Copy result", className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn("Clipboard write failed", err);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#e6e6e6] bg-white px-4 text-[14px] font-medium text-ink-black transition hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40",
        className,
      )}
    >
      {copied ? <CheckIcon className="text-[#00703d]" /> : <CopyIcon />}
      <span aria-live="polite">{copied ? "Copied!" : label}</span>
    </button>
  );
}
