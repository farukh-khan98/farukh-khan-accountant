"use client";

import { usePathname } from "next/navigation";
import { ShareIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import { shareUrl } from "@/lib/share";

interface ShareWhatsAppProps {
  text: string;
  label?: string;
  className?: string;
}

/** Sends the result with a link back to the tool, so the person who gets it can open it and try their own numbers. */
export default function ShareWhatsApp({ text, label = "Share on WhatsApp", className }: ShareWhatsAppProps) {
  const toolUrl = shareUrl(usePathname());
  const href = `https://wa.me/?text=${encodeURIComponent(`${text}\n\nFree tool: ${toolUrl}`)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#e6e6e6] bg-white px-4 text-[14px] font-medium text-ink-black transition hover:border-[#00703d] hover:text-[#00703d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        className,
      )}
    >
      <ShareIcon />
      <span>{label}</span>
    </a>
  );
}
