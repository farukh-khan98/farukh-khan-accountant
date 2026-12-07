"use client";

import { useEffect, useRef } from "react";
import { cn } from "./helper";

/** Top-right toast in the site's blue theme (green check for success, red for errors). It removes itself after `duration` ms. */
export default function Toast({ message, tone, onClose, duration = 3000 }: { message: string; tone: "success" | "error"; onClose: () => void; duration?: number }) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // the parent re-mounts the toast (key) on every new submit, so this timer starts once per toast
  useEffect(() => {
    const t = setTimeout(() => close.current(), duration);
    return () => clearTimeout(t);
  }, [duration]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed top-4 right-4 left-4 z-[100] flex justify-end sm:top-6 sm:right-6 sm:left-auto">
      <div
        className={cn(
          "pointer-events-auto flex max-w-[380px] animate-[fk-toast-in_0.45s_cubic-bezier(0.16,1,0.3,1)] items-start gap-3 overflow-hidden rounded-2xl border-4 border-white bg-[linear-gradient(180deg,#ffffff_20%,#e4efff_100%)] py-3.5 pr-4 pl-4 shadow-[0_18px_40px_-12px_rgb(18_86_255/0.35)] motion-reduce:animate-none",
        )}
      >
        <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-white", tone === "success" ? "bg-[linear-gradient(180deg,#1256ff,#0088ff)]" : "bg-[#f83434]")} aria-hidden>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            {tone === "success" ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <path d="M7 7l10 10M17 7 7 17" />}
          </svg>
        </span>
        <p className="text-[15px] leading-[22px] font-medium text-ink-black">{message}</p>
        <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 ml-1 grid size-6 shrink-0 place-items-center rounded-full text-[#555] transition-colors hover:text-brand">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
