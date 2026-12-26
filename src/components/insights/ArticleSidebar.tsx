"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import type { TocItem } from "@/lib/insights";
import { copyText, shareOrCopy, shareUrl } from "@/lib/share";
import type { InsightsPageData } from "@/types/insights";
import NewsletterBox from "./NewsletterBox";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, XIcon } from "./InsightIcons";

interface Labels {
  tocLabel: string;
  shareLabel: string;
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
              active === t.id ? "bg-[#0068cf] text-white" : "text-[#555] hover:text-brand",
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
  { name: "X", url: (u: string, t: string) => `https://x.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`, icon: <XIcon /> },
  { name: "WhatsApp", url: (u: string, t: string) => `https://wa.me/?text=${encodeURIComponent(`${t}\n\n${u}`)}`, icon: <WhatsAppIcon /> },
];

export function ShareButtons({ title, labels }: { title: string; labels: Labels }) {
  const url = shareUrl(usePathname());
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  // Instagram accepts no links from websites. Phones get the share sheet (Instagram is in it); on a computer the link is
  // copied and the next step is shown here first, because a new tab would open on top of the message.
  const instagram = async () => {
    if (window.matchMedia("(pointer: coarse)").matches) {
      const outcome = await shareOrCopy({ title, url });
      setCopy(outcome === "shared" ? "idle" : outcome);
      return;
    }
    setCopy((await copyText(url)) ? "copied" : "failed");
  };
  const btn =
    "grid size-12 place-items-center rounded-full border border-[#0088ff] bg-white transition-[background-color,transform] hover:bg-[#eaf3ff] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  return (
    <div>
      <div className="flex flex-wrap items-center gap-[11px]">
        <button type="button" onClick={instagram} aria-label={`${labels.shareOnLabel} Instagram`} className={btn}>
          <InstagramIcon />
        </button>
        {NETWORKS.map((n) => (
          <a key={n.name} href={n.url(url, title)} target="_blank" rel="noopener noreferrer" aria-label={`${labels.shareOnLabel} ${n.name}`} className={btn}>
            {n.icon}
          </a>
        ))}
      </div>
      <div role="status">
        {copy === "copied" ? (
          <div className="mt-4 rounded-2xl border border-[#cfe0ff] bg-[#f5f8ff] p-4 text-[15px] leading-6 text-body">
            <p className="flex items-center gap-2 font-semibold text-ink-black">
              <CheckIcon className="size-5 shrink-0 text-[#00703d]" />
              {labels.copiedLabel}
            </p>
            <p className="mt-1">Instagram does not take links from websites, so open a chat there and paste it.</p>
            <a
              href="https://www.instagram.com/direct/inbox/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-brand px-5 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Open Instagram messages
            </a>
          </div>
        ) : null}
        {copy === "failed" ? <p className="mt-3 text-[15px] leading-6 text-[#b91c1c]">Could not copy the link. Copy it from the address bar.</p> : null}
      </div>
    </div>
  );
}

/** The small share icon at the end of the date row: the device's share sheet where there is one, otherwise copies the link. */
export function ShareIconButton({ title, label }: { title: string; label: string }) {
  const url = shareUrl(usePathname());
  const [done, setDone] = useState(false);
  const share = async () => {
    if ((await shareOrCopy({ title, url })) !== "copied") return;
    setDone(true);
    setTimeout(() => setDone(false), 2000);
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
