import Image from "next/image";
import type { CSSProperties } from "react";
import type { Media } from "@/types/common";

interface CmsImageProps {
  image: Media;
  className?: string;
  priority?: boolean;
  /** Download straight away instead of waiting until scrolled near, keeping the usual (low) priority. */
  eager?: boolean;
  sizes?: string;
  style?: CSSProperties;
  /** Override the compression quality (1-100) for artwork that must stay crisp. */
  quality?: number;
  /** Drift speed while scrolling (e.g. 0.1). Only for decorative artwork. */
  parallax?: number;
}

/**
 * Fixed-size <Image> for artwork and logos coming from Sanity. SVGs are served as-is.
 * Images without alt text are decorative: they load at low priority and lower quality so they never
 * compete with the content the visitor is waiting for (the hero photo).
 */
export default function CmsImage({ image, className, priority, eager, sizes, style, parallax, quality }: CmsImageProps) {
  const decorative = !image.alt;
  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading={priority || eager ? "eager" : undefined}
      sizes={sizes ?? `${Math.min(image.width, 1200)}px`}
      quality={quality ?? (decorative ? 50 : 75)}
      fetchPriority={priority ? "high" : decorative ? "low" : undefined}
      unoptimized={/\.svg(\?|$)/.test(image.src)}
      aria-hidden={decorative ? true : undefined}
      className={className}
      style={style}
      data-parallax={parallax}
    />
  );
}
