import Image from "next/image";
import { cn } from "@/components/common/helper";
import type { Media } from "@/types/common";

/** Round channel picture, like the avatar beside every YouTube title. Decorative: the name is always written next to it. */
export default function ChannelAvatar({ avatar, className = "size-9", sizes = "40px" }: { avatar: Media; className?: string; sizes?: string }) {
  return (
    <span aria-hidden className={cn("relative block shrink-0 overflow-hidden rounded-full bg-[#dfe7f7]", className)}>
      <Image src={avatar.src} alt="" fill sizes={sizes} quality={65} className="object-cover object-top" />
    </span>
  );
}
