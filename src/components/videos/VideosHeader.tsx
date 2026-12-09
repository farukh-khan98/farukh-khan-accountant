import Link from "next/link";
import { after } from "@/components/common/helper";
import type { AccentHeading } from "@/types/common";

/** Slim page title for the Videos pages (no big hero: the videos come first, like a video site). */
export default function VideosHeader({ heading, description, backHref, backLabel }: { heading: AccentHeading; description?: string; backHref?: string; backLabel?: string }) {
  return (
    <header className="container-x pt-[104px] lg:pt-[140px]">
      <div className="mx-auto max-w-[1280px]">
        {backHref && backLabel ? (
          <Link href={backHref} prefetch={false} className="intro mb-3 inline-flex text-[16px] leading-6 font-medium text-brand-sky-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            ← {backLabel}
          </Link>
        ) : null}
        <h1 style={after(100)} className="intro font-heading text-[32px] leading-[40px] font-semibold text-ink-black lg:text-[48px] lg:leading-[58px]">
          {heading.lead} <em className="font-normal">{heading.accent}</em>
        </h1>
        {description ? (
          <p style={after(250)} className="intro text-lead mt-3 max-w-[760px]">
            {description}
          </p>
        ) : null}
      </div>
    </header>
  );
}
