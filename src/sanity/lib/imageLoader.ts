/**
 * Global next/image loader (see next.config.ts `images.loaderFile`).
 * - Sanity images: resized, compressed and converted (WebP/AVIF) by Sanity's own CDN — fast, cached at the edge,
 *   and it doesn't use the hosting provider's image-optimisation quota.
 * - Everything else (files in /public): Next.js built-in optimiser.
 */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith("https://cdn.sanity.io/")) {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality ?? 75));
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "max");
    return url.toString();
  }
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality ?? 75}`;
}
