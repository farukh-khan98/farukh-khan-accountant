"use client";

import { useEffect } from "react";

/**
 * Mounted on the contact page only. A "Book a Call" click there scrolls back up to the form every time;
 * the router alone skips the scroll once the address already ends in #contact-form.
 */
export default function ScrollToForm() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // leave "open in new tab" clicks to the browser
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target as Element).closest('a[href="/contact#contact-form"]')) return;
      const form = document.getElementById("contact-form");
      if (!form) return;
      e.preventDefault(); // the <Link> does not navigate when the click is already handled
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      form.scrollIntoView({ behavior: reduce ? "instant" : "smooth" });
    };
    // capture phase, so this runs before the link's own click handler
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
