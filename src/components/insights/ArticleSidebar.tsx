"use client";

import { useEffect, useState } from "react";
import { CheckIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import type { TocItem } from "@/lib/insights";
import type { InsightsPageData } from "@/types/insights";
import NewsletterBox from "./NewsletterBox";
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon, XIcon } from "./InsightIcons";

interface Labels {
  tocLabel: string;
  shareLabel: string;
  copyLabel: string;
  copiedLabel: string;
  shareOnLabel: string;
}

/**
 * Which heading is being read right now (for the highlighted item in the table of contents). It is the last heading that
 * has reached the upper half of the screen; at the very bottom of the page the last heading wins, because a short final
 * section can never scroll up that far.
 */
function useActiveHeading(idList: string[]) {
  const key = idList.join("|");
  const [active, setActive] = useState<string | null>(idList[0] ?? null);
  useEffect(() => {
    const ids = key.split("|");
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!els.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
      const current = atBottom ? els[els.length - 1] : [...els].reverse().find((el) => el.getBoundingClientRect().top < window.innerHeight * 0.4);
      setActive(current?.id ?? ids[0] ?? null);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [key]);
  return active;
}

function TocList({ toc, active, onPick }: { toc: TocItem[]; active: string | null; onPick?: () => void }) {
  return (
    <ol className="flex flex-col gap-2">
      {toc.map((t) => (
        <li key={t.id}>
          <a
            href={`#${t.id}`}
            onClick={onPick}
            aria-current={active === t.id ? "location" : undefined}
            className={cn(
              "flex min-h-8 items-start gap-1.5 px-[22px] py-1 text-[16px] leading-[22px] transition-colors",
              active === t.id ? "bg-[#0088ff] text-white" : "text-[#555] hover:text-brand",
            )}
          >
            <span className="shrink-0">{t.number}.</span>
            <span>{t.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

const NETWORKS = [
  { name: "Facebook", url: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`, icon: <FacebookIcon /> },
  { name: "X", url: (u: string, t: string) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`, icon: <XIcon /> },
  { name: "LinkedIn", url: (u: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`, icon: <LinkedInIcon /> },
  { name: "WhatsApp", url: (u: string, t: string) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}`, icon: <WhatsAppIcon /> },
];

export function ShareButtons({ title, labels }: { title: string; labels: Labels }) {
  const [copied, setCopied] = useState(false);
  const open = (build: (u: string, t: string) => string) => () => window.open(build(window.location.href, title), "_blank", "noopener,noreferrer");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  const btn =
    "grid size-12 place-items-center rounded-full border border-[#0088ff] bg-white transition-[background-color,transform] hover:bg-[#eaf3ff] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  return (
    <div className="flex flex-wrap items-center gap-[11px]">
      {/* Instagram has no web share link, so (as on most blogs) this one copies the article link to paste into a post or story */}
      <button type="button" onClick={copy} aria-label={copied ? labels.copiedLabel : labels.copyLabel} className={btn}>
        {copied ? <CheckIcon className="size-7 text-[#0088ff]" /> : <InstagramIcon />}
      </button>
      {NETWORKS.map((n) => (
        <button key={n.name} type="button" onClick={open(n.url)} aria-label={`${labels.shareOnLabel} ${n.name}`} className={btn}>
          {n.icon}
        </button>
      ))}
      <span role="status" className="sr-only">
        {copied ? labels.copiedLabel : ""}
      </span>
    </div>
  );
}

/** The small share icon at the end of the date row: the phone's share sheet where there is one, otherwise copies the link. */
export function ShareIconButton({ title, label }: { title: string; label: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }
    } catch {
      /* cancelled or blocked */
    }
  };
  return (
    <button type="button" onClick={share} aria-label={label} className="grid size-10 place-items-center rounded-full text-brand transition-colors hover:bg-[#e7eeff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      {done ? (
        <CheckIcon className="size-6" />
      ) : (
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
      )}
    </button>
  );
}

/** Phones: a collapsible table of contents above the article. */
export function MobileToc({ toc, label }: { toc: TocItem[]; label: string }) {
  const [open, setOpen] = useState(false);
  const active = useActiveHeading(toc.map((t) => t.id));
  if (!toc.length) return null;
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="overflow-hidden rounded-2xl border border-[#e6e6e6] bg-white lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-[14px] leading-[18px] font-semibold tracking-wider text-ink-black uppercase [&::-webkit-details-marker]:hidden">
        {label}
        <svg aria-hidden viewBox="0 0 24 24" className={cn("size-5 text-brand transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="pb-2">
        <TocList toc={toc} active={active} onPick={() => setOpen(false)} />
      </div>
    </details>
  );
}

interface SidebarProps {
  toc: TocItem[];
  title: string;
  labels: Labels;
  newsletter: InsightsPageData["detail"]["newsletter"];
}

/** Figma right column (364 wide): table of contents card, share buttons and the newsletter box. Sticks while you read. */
export default function ArticleSidebar({ toc, title, labels, newsletter }: SidebarProps) {
  const active = useActiveHeading(toc.map((t) => t.id));
  return (
    <aside className="hidden lg:sticky lg:top-28 lg:flex lg:flex-col lg:gap-[30px] lg:self-start">
      <nav aria-label={labels.tocLabel} className="overflow-hidden rounded-2xl border-4 border-white bg-[linear-gradient(180deg,#ffffff_20%,#e4efff_100%)] pb-[26px] shadow-[0_18px_40px_-12px_rgb(18_86_255/0.2),inset_0_1px_1px_#ffffffe6]">
        <p className="font-heading px-[17px] pt-[21px] pb-[22px] text-[20px] leading-6 font-bold tracking-[-0.02em] text-ink-black uppercase">{labels.tocLabel}</p>
        <TocList toc={toc} active={active} />
      </nav>
      <div>
        <p className="font-heading mb-[18px] text-[20px] leading-6 font-bold tracking-[-0.02em] text-ink-black uppercase">{labels.shareLabel}</p>
        <ShareButtons title={title} labels={labels} />
      </div>
      <NewsletterBox copy={newsletter} />
    </aside>
  );
}
