import Image from "next/image";
import type { Media } from "@/types/common";

interface CmsImageProps {
  image: Media;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

/** Fixed-size <Image> for artwork and logos coming from Sanity. SVGs are served as-is. */
export default function CmsImage({ image, className, priority, sizes }: CmsImageProps) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      priority={priority}
      sizes={sizes}
      unoptimized={/\.svg(\?|$)/.test(image.src)}
      aria-hidden={image.alt ? undefined : true}
      className={className}
    />
  );
}
