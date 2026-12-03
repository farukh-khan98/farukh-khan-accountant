"use client";

import { useEffect } from "react";

/**
 * Magnetic spotlight for every `data-magnetic` button: while the pointer is over it, the button leans a little
 * toward the pointer and the CSS spotlight follows it (see globals.css). One delegated listener for the whole site.
 * Only runs for a real mouse/trackpad, never for touch, and never with reduced motion.
 * Only elements React has already attached to are touched, so hydration never sees a changed style.
 */
const attached = (el: Element) => {
  for (const key in el) if (key.startsWith("__reactFiber$")) return true;
  return false;
};

export default function MagneticButtons() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let active: HTMLElement | null = null;
    const ready = new WeakSet<Element>();

    const release = (el: HTMLElement) => {
      el.style.removeProperty("--mag-x");
      el.style.removeProperty("--mag-y");
    };

    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-magnetic]") ?? null;
      if (active && active !== el) release(active);
      active = null;
      if (!el) return;
      if (!ready.has(el)) {
        if (!attached(el)) return;
        ready.add(el);
      }
      active = el;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      el.style.setProperty("--mx", `${x.toFixed(0)}px`);
      el.style.setProperty("--my", `${y.toFixed(0)}px`);
      el.style.setProperty("--mag-x", `${((x - r.width / 2) * 0.12).toFixed(1)}px`);
      el.style.setProperty("--mag-y", `${((y - r.height / 2) * 0.25 - 2).toFixed(1)}px`);
    };
    const onLeave = () => {
      if (active) release(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (active) release(active);
    };
  }, []);

  return null;
}
