"use client";

import { useEffect, useState } from "react";
import type { Media } from "@/types/common";
import CmsImage from "./CmsImage";

/**
 * Purely decorative image that starts loading once the page is idle (after the content that matters has
 * painted), then fades in. Keeps it out of the way of the hero photo, which is the largest paint.
 */
export default function DeferredCmsImage({ image, className, sizes }: { image: Media; className?: string; sizes?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const start = () => setShow(true);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(start, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(start, 1200);
    return () => window.clearTimeout(id);
  }, []);

  if (!show) return null;
  return <CmsImage image={image} className={`${className ?? ""} animate-[fk-fade-in_600ms_ease-out]`} sizes={sizes} />;
}
