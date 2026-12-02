import type { ReactNode } from "react";
import { cn } from "./helper";

interface SectionProps {
  id?: string;
  className?: string;
  children: ReactNode;
}

/** Full-bleed section; vertical rhythm is set per section with padding classes. */
export default function Section({ id, className, children }: SectionProps) {
  return (
    <section id={id} className={cn("relative scroll-mt-24", className)}>
      {children}
    </section>
  );
}
