import type { CSSProperties, ElementType, ReactNode } from "react";
import type { AccentHeading } from "@/types/common";
import { cn } from "./helper";

interface SectionHeadingProps {
  heading: AccentHeading;
  as?: ElementType;
  /** Typography preset: h1 (hero) or h2 (sections). */
  size?: "h1" | "h2";
  className?: string;
  /** Force a line break after the lead text on desktop (matches Figma wraps). */
  breakAfterLead?: boolean;
  /** Play the page-load word animation (for a page's main heading) instead of the scroll reveal. */
  intro?: boolean;
}

/**
 * Each word sits in a clipping mask and slides up from below (see the `.w` rules in globals.css).
 * h2 headings do it when they scroll into view; the h1 does it once when the page loads.
 */
function Words({ text, start }: { text: string; start: number }) {
  const out: ReactNode[] = [];
  let n = start;
  text.split(/(\s+)/).forEach((chunk, i) => {
    if (!chunk) return;
    if (/^\s+$/.test(chunk)) {
      out.push(" ");
      return;
    }
    out.push(
      <span key={i} className="w">
        <span style={{ "--i": n++ } as CSSProperties}>{chunk}</span>
      </span>,
    );
  });
  return <>{out}</>;
}

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** "\n" in CMS text becomes a line break from md up (collapses to a space on small screens). */
function lines(text: string, start: number) {
  let n = start;
  return text.split("\n").flatMap((part, i) => {
    const at = n;
    n += wordCount(part);
    return i === 0
      ? [<Words key="p0" text={part} start={at} />]
      : [
          <br key={`b${i}`} className="hidden md:block" />,
          <span key={`s${i}`} className="md:hidden"> </span>,
          <Words key={`p${i}`} text={part} start={at} />,
        ];
  });
}

/** Heading with a bold lead and an italic accent: "Where I've <em>Kept The Books</em>". */
export default function SectionHeading({
  heading,
  as: Tag = "h2",
  size = "h2",
  className,
  breakAfterLead,
  intro,
}: SectionHeadingProps) {
  const accentStart = wordCount(heading.lead);
  const isHero = size === "h1" || Boolean(intro);
  return (
    <Tag
      className={cn(size === "h1" ? "text-h1" : "text-h2", isHero && "heading-intro", className)}
      {...(isHero ? {} : { "data-reveal": "words" })}
    >
      {lines(heading.lead, 0)}
      {breakAfterLead ? (
        <>
          <span className="md:hidden"> </span>
          <br className="hidden md:block" />
        </>
      ) : (
        " "
      )}
      <span className="accent">{lines(heading.accent, accentStart)}</span>
      {heading.tail ? ` ${heading.tail}` : null}
    </Tag>
  );
}
