import { ArrowUpIcon } from "./Icons";
import { cn } from "./helper";

export default function BackToTop({ className }: { className?: string }) {
  return (
    <a
      href="#top"
      aria-label="Back to top"
      data-magnetic=""
      className={cn(
        "grid size-12 place-items-center rounded-full bg-brand text-white shadow-[0_10px_24px_rgb(18_86_255/0.5)] transition-transform lg:size-[60px]",
        className,
      )}
    >
      <ArrowUpIcon />
    </a>
  );
}
