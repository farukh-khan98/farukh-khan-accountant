"use client";

import Link from "next/link";
import { useState } from "react";
import type { Media } from "@/types/common";
import type { NavLink } from "@/types/home";
import Button from "./Button";
import CmsImage from "./CmsImage";
import { CloseIcon, MenuIcon } from "./Icons";
import { cn } from "./helper";

/** Absolute header that floats over each page's hero. Black nav pill on desktop, drawer on mobile. */
interface HeaderProps {
  logo: Media;
  logoLabel: string;
  nav: NavLink[];
  cvLabel: string;
  cvHref: string;
}

export default function Header({ logo, logoLabel, nav, cvLabel, cvHref }: HeaderProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="absolute inset-x-0 top-0 z-50 pt-5 lg:pt-6">
      <div className="container-x flex items-center justify-between">
        <Link href="/" aria-label={logoLabel} className="shrink-0 lg:-mt-1">
          <CmsImage image={logo} priority className="h-9 w-auto lg:h-[41px]" />
        </Link>

        {/* Desktop nav pill: 660x67, bg #010101, pad 8/8/8/24 */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-5 rounded-full bg-ink-black py-2 pr-2 pl-6 lg:flex xl:gap-[30px]"
        >
          <ul className="flex items-center gap-4 xl:gap-5">
            {nav.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block py-3 text-[16px] leading-6 text-white transition-opacity hover:opacity-70">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <Button href={cvHref} variant="flat" size="md" className="!px-5">
            {cvLabel}
          </Button>
        </nav>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-full bg-ink-black text-white lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      <div
        id="mobile-nav"
        className={cn(
          "container-x overflow-hidden transition-[max-height,opacity] duration-300 lg:hidden",
          open ? "max-h-[520px] opacity-100" : "pointer-events-none max-h-0 opacity-0",
        )}
      >
        <nav aria-label="Mobile" className="mt-3 rounded-3xl bg-ink-black p-4">
          <ul className="flex flex-col">
            {nav.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-3 text-[17px] text-white hover:bg-white/10"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <Button href={cvHref} variant="flat" size="md" className="mt-3 w-full">
            {cvLabel}
          </Button>
        </nav>
      </div>
    </header>
  );
}
