"use client";

import { useState } from "react";
import { cn } from "@/components/common/helper";
import { ShareIcon } from "./PlayIcon";

/**
 * Share a video: the phone's share sheet when there is one, otherwise the link is copied (and the label briefly says so).
 * `path` is the page's own address, e.g. /videos/abc.
 */
export default function ShareButton({ path, title, label, copiedLabel, className, labelClassName, iconClassName, iconWrapClassName }: { path: string; title: string; label: string; copiedLabel: string; className?: string; labelClassName?: string; iconClassName?: string; iconWrapClassName?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
      } catch (error) {
        // closing the share sheet is not an error worth reporting
        if ((error as Error)?.name !== "AbortError") console.error("[share] failed", error);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("[share] could not copy the link", error);
    }
  }

  return (
    <button type="button" onClick={share} className={className}>
      {iconWrapClassName ? (
        <span className={iconWrapClassName}>
          <ShareIcon className={iconClassName} />
        </span>
      ) : (
        <ShareIcon className={iconClassName} />
      )}
      <span className={cn(labelClassName)} aria-live="polite">
        {copied ? copiedLabel : label}
      </span>
    </button>
  );
}
