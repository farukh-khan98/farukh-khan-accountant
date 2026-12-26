import Link from "next/link";
import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import { after } from "@/components/common/helper";
import type { AccentHeading } from "@/types/common";
import ShareToolButton from "./ShareToolButton";

interface ToolHeroProps {
  heading: AccentHeading;
  lead: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
  chips?: string[];
  badge?: string;
  compactTitle?: boolean;
  /** Name and full web address used by the "Share this tool" button */
  share: { title: string; url: string };
}

export default function ToolHero({
  heading,
  lead,
  breadcrumbs,
  chips = ["100% Free", "No Sign-up", "Runs In Your Browser"],
  badge,
  compactTitle = false,
  share,
}: ToolHeroProps) {
  return (
    <section className="print-hide relative overflow-hidden bg-canvas pt-[104px] pb-10 sm:pt-[118px] sm:pb-12">
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 right-0 h-[420px] w-[72%] max-w-[920px] bg-[radial-gradient(ellipse_at_top_right,rgb(18_86_255/0.09),transparent_68%)]"
      />
      <Container className="relative">
        <nav aria-label="Breadcrumb" className="intro intro-down mb-5 flex flex-wrap items-center gap-2 text-sm text-muted">
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.label} className="inline-flex items-center gap-2">
              {i > 0 ? <span aria-hidden>/</span> : null}
              {crumb.href ? (
                <Link href={crumb.href} prefetch={false} className="hover:text-brand">
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-ink-black">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="max-w-[820px]">
          {badge ? (
            <span style={after(150)} className="intro mb-3 inline-flex items-center rounded-full bg-[#e7eeff] px-3.5 py-1 text-xs font-semibold tracking-wide text-brand uppercase">
              {badge}
            </span>
          ) : null}
          <SectionHeading
            heading={heading}
            as="h1"
            size="h1"
            className={compactTitle ? "!text-[clamp(2rem,3.75vw,3.375rem)]" : undefined}
          />
          <p style={after(450)} className="intro text-lead mt-4 max-w-[700px]">{lead}</p>
          <ul className="mt-6 flex flex-wrap gap-2.5" aria-label="Tool guarantees">
            {chips.map((chip, i) => (
              <li
                key={chip}
                style={after(600 + i * 90)}
                className="intro intro-pop rounded-full border border-[#e6e6e6] bg-white/90 px-4 py-1.5 text-[13px] font-medium text-ink-black shadow-[0_4px_12px_rgb(15_23_42/0.04)]"
              >
                {chip}
              </li>
            ))}
          </ul>
          <div style={after(900)} className="intro mt-5">
            <ShareToolButton {...share} />
          </div>
        </div>
      </Container>
    </section>
  );
}
