import type { Media } from "@/types/common";
import BackToTop from "./BackToTop";
import CmsImage from "./CmsImage";

/** Giant wordmark footer (1440x217 in Figma, wordmark is cropped by the bottom edge). */
export default function Footer({ copyright, wordmark }: { copyright: string; wordmark: Media }) {
  return (
    <footer className="relative h-[clamp(120px,15.07vw,217px)] overflow-hidden bg-white">
      <CmsImage image={wordmark} className="absolute top-[3%] left-[2%] block h-auto w-[96%] max-w-none" />
      <p className="absolute inset-x-0 bottom-[5%] text-center text-[12px] font-semibold leading-[27px] text-[#111] sm:text-[15px] lg:text-[18px]">
        {copyright}
      </p>
      <BackToTop className="absolute right-[1.5%] bottom-[4%] !size-9 sm:!size-12 lg:!size-[60px]" />
    </footer>
  );
}
