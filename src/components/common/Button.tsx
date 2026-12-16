import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowRightIcon } from "./Icons";
import { cn } from "./helper";

type Variant = "primary" | "flat" | "white" | "outline";
type Size = "md" | "lg";

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
  href?: string;
  variant?: Variant;
  size?: Size;
  /** Show the white circular arrow (hero "Get In Touch"). */
  arrow?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

const base =
  "inline-flex items-center justify-center gap-3 rounded-full font-normal whitespace-nowrap transition-[transform,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const variants: Record<Variant, string> = {
  primary: "relative isolate overflow-hidden bg-brand text-white btn-primary-shadow",
  flat: "bg-brand text-white shadow-[0_6px_12px_rgb(4_33_103/0.12),inset_0_1px_1px_rgb(255_255_255/0.4)]",
  white: "bg-white text-ink-black shadow-[0_8px_20px_rgb(0_0_0/0.12)]",
  outline: "text-white border border-white/80",
};

const sizes: Record<Size, string> = {
  md: "h-[51px] px-5 text-[18px] leading-[27px]",
  lg: "h-[54px] px-7 text-[20px] leading-[30px]",
};

/** Pill button used across the site. Renders a Next <Link> when `href` is passed. */
export default function Button({
  href,
  variant = "primary",
  size = "lg",
  arrow,
  icon,
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], arrow && "h-[60px] pr-3 pl-5", className);
  // Magnetic spotlight on hover (see MagneticButtons). The white button needs a blue light to show up.
  const magnetic = { "data-magnetic": variant === "white" ? "light" : "" };
  const content = (
    <>
      {variant === "primary" ? (
        <>
          {/* soft light-blue glow from the top right */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_62%_150%_at_96%_8%,rgb(150_188_255/0.9)_0%,rgb(96_146_255/0.55)_38%,transparent_72%)]"
          />
          {/* sparkle dots */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[46%] btn-sparkle bg-[length:100%_100%] bg-no-repeat"
          />
        </>
      ) : null}
      {icon}
      <span>{children}</span>
      {arrow ? (
        <span className="grid size-9 place-items-center rounded-full border border-white/60 bg-white/90 text-ink-black shadow-[inset_0_1px_1px_#FFFFFF66,0_6px_11.1px_#00663B0D,0_2px_5px_#00663B1A,0_6px_12px_#00663B1F,0_26px_27.4px_#00663B26,0_4px_7px_#FFFFFF2B]">
          <ArrowRightIcon width={18} height={18} strokeWidth={2.8} />
        </span>
      ) : null}
    </>
  );

  // A file (like the CV PDF) is downloaded with a plain link, not routed like a page.
  if (href && /\.pdf$/i.test(href)) {
    return (
      <a href={href} download className={classes} {...magnetic}>
        {content}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} prefetch={false} className={classes} {...magnetic}>
        {content}
      </Link>
    );
  }
  return (
    <button className={classes} {...magnetic} {...rest}>
      {content}
    </button>
  );
}
