import Image from "next/image";
import Link from "next/link";
import { after } from "@/components/common/helper";
import type { VideosPageData } from "@/data/videos";

/**
 * Top of /videos laid out like a YouTube channel page: banner, round photo, channel name (the page's h1), handle and
 * count, a short description, a Subscribe button (opens YouTube) and the Videos / Shorts / Series tabs.
 */
export default function ChannelHeader({ data, count, hasSeries }: { data: Pick<VideosPageData, "channel" | "tabs" | "hero">; count: number; hasSeries: boolean }) {
  const { channel, tabs, hero } = data;
  const subscribe = `${channel.url}?sub_confirmation=1`;
  return (
    <header className="container-x pt-[92px] lg:pt-[124px]">
      <div className="mx-auto max-w-[1280px]">
        {/* banner */}
        <div className="intro relative h-[96px] overflow-hidden rounded-xl bg-[linear-gradient(115deg,#0838b8_0%,#1256ff_48%,#5d9cff_100%)] sm:h-[150px] sm:rounded-2xl lg:h-[190px]">
          <Image src="/images/home/band-ring-right.svg" alt="" width={351} height={351} unoptimized aria-hidden className="pointer-events-none absolute -top-24 -right-16 w-[260px] opacity-40 sm:-top-28 sm:w-[340px]" />
          <Image src="/images/home/band-ring-left.svg" alt="" width={328} height={329} unoptimized aria-hidden className="pointer-events-none absolute -bottom-28 -left-20 w-[240px] opacity-30 sm:w-[320px]" />
          <div className="relative hidden h-full flex-col items-end justify-center gap-3 px-8 text-right sm:flex lg:px-12">
            <p className="font-heading text-[22px] leading-7 font-semibold text-white lg:text-[30px] lg:leading-9">{channel.tagline}</p>
            <ul className="flex flex-wrap justify-end gap-2">
              {channel.bannerTopics.map((t) => (
                <li key={t} className="rounded-full bg-white/15 px-3 py-1 text-[13px] leading-4 font-medium text-white backdrop-blur-sm">{t}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* photo, name, handle, description, subscribe */}
        <div className="mt-4 grid grid-cols-[72px_1fr] items-center gap-x-4 gap-y-3 sm:mt-6 sm:grid-cols-[120px_1fr] sm:gap-x-6 sm:gap-y-2 lg:grid-cols-[160px_1fr]">
          <div style={after(150)} className="intro relative size-[72px] overflow-hidden rounded-full bg-[#dfe7f7] sm:row-span-3 sm:size-[120px] lg:size-[160px]">
            <Image src={channel.photo.src} alt={channel.photo.alt} fill priority sizes="(min-width: 1024px) 160px, (min-width: 640px) 120px, 72px" quality={75} className="object-cover object-top" />
          </div>
          <div style={after(200)} className="intro min-w-0">
            <h1 className="font-heading text-[24px] leading-[30px] font-bold text-ink-black sm:text-[34px] sm:leading-[42px] lg:text-[40px] lg:leading-[48px]">{channel.name}</h1>
            <p className="mt-1 text-[14px] leading-5 text-[#606060]">
              {channel.handle} · {count} {channel.videosLabel}
            </p>
          </div>
          <p style={after(260)} className="intro col-span-2 line-clamp-2 max-w-[680px] text-[15px] leading-[22px] text-[#606060] sm:col-span-1 sm:col-start-2">
            {hero.description}
          </p>
          <div style={after(320)} className="intro col-span-2 sm:col-span-1 sm:col-start-2">
            <a
              href={subscribe}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-full items-center justify-center rounded-full bg-ink-black px-5 text-[15px] font-medium text-white transition-colors hover:bg-[#272727] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:w-auto"
            >
              {channel.subscribeLabel}
              <span className="sr-only"> (opens YouTube in a new tab)</span>
            </a>
          </div>
        </div>

        {/* tabs */}
        <nav aria-label={channel.name} className="mt-5 border-b border-[#e5e5e5] sm:mt-6">
          <ul className="flex gap-6 overflow-x-auto text-[16px] leading-6 font-semibold [scrollbar-width:none] sm:gap-8 [&::-webkit-scrollbar]:hidden">
            <li>
              <Link href="/videos" prefetch={false} aria-current="page" className="block border-b-2 border-ink-black pb-3 text-ink-black focus-visible:outline-2 focus-visible:outline-brand">
                {tabs.videos}
              </Link>
            </li>
            <li>
              <Link href="/videos/shorts" prefetch={false} className="block border-b-2 border-transparent pb-3 text-[#606060] transition-colors hover:border-[#bdbdbd] hover:text-ink-black focus-visible:outline-2 focus-visible:outline-brand">
                {tabs.shorts}
              </Link>
            </li>
            {hasSeries ? (
              <li>
                <a href="#series" className="block border-b-2 border-transparent pb-3 text-[#606060] transition-colors hover:border-[#bdbdbd] hover:text-ink-black focus-visible:outline-2 focus-visible:outline-brand">
                  {tabs.series}
                </a>
              </li>
            ) : null}
          </ul>
        </nav>
      </div>
    </header>
  );
}
