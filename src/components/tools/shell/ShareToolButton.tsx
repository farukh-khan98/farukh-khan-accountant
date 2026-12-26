"use client";

import { useState } from "react";
import { CheckIcon, ShareIcon } from "@/components/common/Icons";
import { shareOrCopy } from "@/lib/share";

/** Shares the tool's own link: the device's share sheet where there is one, otherwise the link is copied. */
export default function ShareToolButton({ title, url }: { title: string; url: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const share = async () => {
    const outcome = await shareOrCopy({ title, text: `${title} (free online tool)`, url });
    if (outcome === "shared") return;
    setStatus(outcome);
    setTimeout(() => setStatus("idle"), 2500);
  };

  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-brand/30 bg-white px-5 text-[14px] font-medium text-brand transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {status === "copied" ? <CheckIcon className="text-[#00703d]" /> : <ShareIcon />}
      <span aria-live="polite">
        {status === "copied" ? "Link copied!" : status === "failed" ? "Could not copy the link" : "Share this tool"}
      </span>
    </button>
  );
}
