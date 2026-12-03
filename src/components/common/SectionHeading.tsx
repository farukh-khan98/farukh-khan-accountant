import type { ElementType } from "react";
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
}

/** "\n" in CMS text becomes a line break from md up (collapses to a space on small screens). */
function lines(text: string) {
  return text.split("\n").flatMap((part, i) =>
    i === 0 ? [part] : [<br key={i} className="hidden md:block" />, <span key={`s${i}`} className="md:hidden"> </span>, part],
  );
}

/** Heading with a bold lead and an italic accent: "Where I've <em>Kept The Books</em>". */
export default function SectionHeading({
  heading,
  as: Tag = "h2",
  size = "h2",
  className,
  breakAfterLead,
}: SectionHeadingProps) {
  return (
    <Tag className={cn(size === "h1" ? "text-h1" : "text-h2", className)}>
      {lines(heading.lead)}
      {breakAfterLead ? (
        <>
          <span className="md:hidden"> </span>
          <br className="hidden md:block" />
        </>
      ) : (
        " "
      )}
      <span className="accent">{lines(heading.accent)}</span>
      {heading.tail ? ` ${heading.tail}` : null}
    </Tag>
  );
}
