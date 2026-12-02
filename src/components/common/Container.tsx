import type { ElementType, ReactNode } from "react";
import { cn } from "./helper";

interface ContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/** Centered 1440px max-width wrapper with Figma's fluid left/right padding (100px @ 1440). */
export default function Container({ as: Tag = "div", className, children }: ContainerProps) {
  return <Tag className={cn("container-x", className)}>{children}</Tag>;
}
