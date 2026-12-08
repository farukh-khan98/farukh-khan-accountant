"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  // Whenever the page changes (a link, the browser back button, anything), the mobile menu folds away by itself.
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setOpen(false);
  }

  return (
    <header className="absolute inset-x-0 top-0 z-50 pt-5 lg:pt-6">
      <div className="container-x flex items-center justify-between">
        <Link href="/" prefetch={false} aria-label={logoLabel} onClick={() => setOpen(false)} className="intro intro-down shrink-0 lg:-mt-1">
          <CmsImage image={logo} priority className="h-9 w-auto lg:h-[41px]" />
        </Link>

        {/* Desktop nav pill: 660x67, bg #010101, pad 8/8/8/24 */}
        <nav
          aria-label="Primary"
          className="intro intro-down hidden items-center gap-5 rounded-full bg-ink-black py-2 pr-2 pl-6 lg:flex xl:gap-[30px]"
        >
          <ul className="flex items-center gap-4 xl:gap-5">
            {nav.map((l) => {
              const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(`${l.href}/`));
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block whitespace-nowrap py-3 text-[16px] leading-6 transition-opacity hover:opacity-70",
                      active ? "text-brand-sky" : "text-white",
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Button href={cvHref} variant="flat" size="md" className="!px-5">
            {cvLabel}
          </Button>
        </nav>

        <button
          type="button"
          className="intro intro-down grid size-11 place-items-center rounded-full bg-ink-black text-white lg:hidden"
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
        inert={!open}
        className={cn(
          "container-x overflow-hidden transition-[max-height,opacity] duration-300 lg:hidden",
          open ? "max-h-[520px] opacity-100" : "pointer-events-none max-h-0 opacity-0",
        )}
      >
        {/* any link tapped inside the menu (including the CV button) closes it, also for same-page links */}
        <nav
          aria-label="Mobile"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setOpen(false);
          }}
          className="mt-3 rounded-3xl bg-ink-black p-4"
        >
          <ul className="flex flex-col">
            {nav.map((l) => {
              const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(`${l.href}/`));
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn("block rounded-xl px-3 py-3 text-[17px] hover:bg-white/10", active ? "text-brand-sky" : "text-white")}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Button href={cvHref} variant="flat" size="md" className="mt-3 w-full">
            {cvLabel}
          </Button>
        </nav>
      </div>
    </header>
  );
}
