import { ShareIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";

interface ShareWhatsAppProps {
  text: string;
  label?: string;
  className?: string;
}

export default function ShareWhatsApp({ text, label = "Share on WhatsApp", className }: ShareWhatsAppProps) {
  const href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#e6e6e6] bg-white px-4 text-[14px] font-medium text-ink-black transition hover:border-[#00864a] hover:text-[#00864a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        className,
      )}
    >
      <ShareIcon />
      <span>{label}</span>
    </a>
  );
}
