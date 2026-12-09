import Link from "next/link";
import type { Media } from "@/types/common";
import type { NavLink } from "@/types/home";
import CmsImage from "./CmsImage";

/** Giant wordmark footer (1440x217 in Figma, wordmark is cropped by the bottom edge), with the site links above it. */
export default function Footer({ copyright, wordmark, nav }: { copyright: string; wordmark: Media; nav: NavLink[] }) {
  return (
    <footer className="bg-white">
      <nav aria-label="Footer" className="container-x pt-8 lg:pt-10">
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:gap-x-8">
          {nav.map((l) => (
            <li key={l.href}>
              <Link href={l.href} prefetch={false} className="inline-block py-1.5 text-[15px] leading-6 font-medium text-ink-black transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:text-[16px]">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="relative h-[clamp(120px,15.07vw,217px)] overflow-hidden">
        <CmsImage image={wordmark} className="absolute top-[3%] left-[2%] block h-auto w-[96%] max-w-none" />
        <p className="absolute inset-x-0 bottom-[5%] text-center text-[12px] font-semibold leading-[27px] text-[#111] sm:text-[15px] lg:text-[18px]">
          {copyright}
        </p>
      </div>
    </footer>
  );
}
