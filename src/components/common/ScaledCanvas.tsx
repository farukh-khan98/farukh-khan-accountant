"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface ScaledCanvasProps {
  /** Design width/height in px (Figma frame size). */
  width: number;
  height: number;
  children: ReactNode;
  className?: string;
}

/**
 * Renders absolutely-positioned Figma artwork at design size and scales it down to fit the
 * available width (never up). Used for intricate compositions like the career chart.
 */
export default function ScaledCanvas({ width, height, children, className }: ScaledCanvasProps) {
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={outer} className={className} style={{ height: height * scale, maxWidth: width, marginInline: "auto" }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left", position: "relative" }}>
        {children}
      </div>
    </div>
  );
}
