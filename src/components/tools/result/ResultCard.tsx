"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/components/common/helper";
import BreakdownList, { type BreakdownRow } from "./BreakdownList";
import CopyButton from "./CopyButton";
import PrintButton from "./PrintButton";
import ShareWhatsApp from "./ShareWhatsApp";

interface ResultCardProps {
  title: string;
  primaryValue: string;
  /** Optional numeric value for subtle count transition (respects prefers-reduced-motion). */
  animateNumber?: number | null;
  formatAnimated?: (n: number) => string;
  primarySubtext?: string;
  badges?: Array<{ label: string; tone?: "brand" | "success" | "amber" | "neutral" }>;
  rows?: BreakdownRow[];
  copyText?: string;
  whatsappText?: string;
  showPrint?: boolean;
  footer?: ReactNode;
  emptyMessage?: string;
  isEmpty?: boolean;
  className?: string;
}

const BADGE_STYLE = {
  brand: "bg-[#e7eeff] text-brand",
  success: "bg-[#e6f7ef] text-[#00703d]",
  amber: "bg-[#fef3c7] text-[#92400e]",
  neutral: "bg-canvas text-muted",
};

export default function ResultCard({
  title,
  primaryValue,
  animateNumber,
  formatAnimated,
  primarySubtext,
  badges = [],
  rows = [],
  copyText,
  whatsappText,
  showPrint = true,
  footer,
  emptyMessage = "Enter values on the left to see live results.",
  isEmpty = false,
  className,
}: ResultCardProps) {
  /** In-between figure, tied to the number it is moving to so an interrupted animation can never stay on screen */
  const [animated, setAnimated] = useState<{ to: number; text: string } | null>(null);
  const prevNumRef = useRef<number | null>(animateNumber ?? null);

  useEffect(() => {
    if (
      animateNumber === null ||
      animateNumber === undefined ||
      !formatAnimated ||
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      prevNumRef.current = animateNumber ?? null;
      return;
    }

    const from = prevNumRef.current ?? animateNumber;
    const to = animateNumber;
    if (from === to) return;

    let rafId = 0;
    const start = performance.now();
    const duration = 220;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) * (1 - t);
      const val = from + (to - from) * eased;
      if (t < 1) {
        setAnimated({ to, text: formatAnimated(val) });
        rafId = requestAnimationFrame(tick);
      } else {
        setAnimated(null);
        prevNumRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animateNumber, formatAnimated]);

  const displayValue = animated && animated.to === animateNumber ? animated.text : primaryValue;

  return (
    <div
      aria-live="polite"
      className={cn(
        "print-area rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium tracking-wide text-muted uppercase">{title}</span>
        {badges.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {badges.map((b) => (
              <span
                key={b.label}
                className={cn("rounded-full px-3 py-1 text-xs font-semibold", BADGE_STYLE[b.tone ?? "neutral"])}
              >
                {b.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {isEmpty ? (
        <div className="my-8 rounded-2xl bg-canvas/70 px-4 py-8 text-center text-[15px] text-muted">{emptyMessage}</div>
      ) : (
        <>
          <div className="mt-3">
            <div className="font-heading text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.1] font-semibold text-brand tabular-nums break-words">
              {displayValue}
            </div>
            {primarySubtext ? <p className="mt-1.5 text-sm text-body">{primarySubtext}</p> : null}
          </div>

          {rows.length > 0 ? (
            <div className="mt-6 border-t border-[#eceef2] pt-5">
              <BreakdownList rows={rows} />
            </div>
          ) : null}

          {copyText || whatsappText || showPrint ? (
            <div className="print-hide mt-6 flex flex-wrap gap-2.5 border-t border-[#eceef2] pt-5">
              {copyText ? <CopyButton text={copyText} /> : null}
              {whatsappText ? <ShareWhatsApp text={whatsappText} /> : null}
              {showPrint ? <PrintButton /> : null}
            </div>
          ) : null}
        </>
      )}

      {footer ? <div className="mt-5">{footer}</div> : null}
    </div>
  );
}
