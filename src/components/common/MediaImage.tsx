import Image from "next/image";
import type { Media } from "@/types/common";
import { cn } from "./helper";

interface MediaImageProps {
  image: Media;
  /** Aspect ratio of the frame, e.g. "4/3" or a number. Defaults to the image's own ratio. */
  aspect?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  fit?: "cover" | "contain";
  /** Overlays positioned inside the image frame. */
  children?: React.ReactNode;
}

/**
 * All site images go through this: a fixed aspect-ratio frame + next/image `fill`,
 * so layout never shifts and Sanity images crop consistently.
 */
export default function MediaImage({
  image,
  aspect,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority,
  className,
  imgClassName,
  fit = "cover",
  children,
}: MediaImageProps) {
  return (
    <div
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio: aspect ?? `${image.width} / ${image.height}` }}
    >
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes={sizes}
        preload={priority}
        quality={priority ? 75 : 65}
        fetchPriority={priority ? "high" : undefined}
        className={cn(fit === "cover" ? "object-cover" : "object-contain", imgClassName)}
      />
      {children}
    </div>
  );
}
