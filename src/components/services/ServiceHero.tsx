import Link from "next/link";
import Button from "@/components/common/Button";
import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { after, cn } from "@/components/common/helper";
import { WHATSAPP_URL, withWhatsAppMessage } from "@/lib/whatsapp";
import type { ServicePageData } from "@/types/services";

/** Small tick used in the floating chips. */
function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0" fill="none">
      <circle cx="10" cy="10" r="10" fill="#1256ff" />
      <path d="m5.6 10.4 2.7 2.7 5.4-5.8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Where each floating chip sits around the picture from lg up (phones show them as a wrapped row instead). */
const spots = [
  "lg:top-[7%] lg:-left-[7%]",
  "lg:top-[30%] lg:-right-[6%]",
  "lg:bottom-[24%] lg:-left-[9%]",
  "lg:bottom-[5%] lg:right-[4%]",
];

/**
 * Service page hero: pale-blue stage with glowing orbs and two slow rings, the heading arriving word by word,
 * the service picture in a card with an orbiting dot, and glass chips bobbing around it.
 */
export default function ServiceHero({ s }: { s: ServicePageData }) {
  const { hero } = s;
  return (
    <section id="top" className="relative overflow-x-clip overflow-y-hidden bg-[#f6f6f6]">
      {/* stage: soft glows */}
      <span aria-hidden className="svc-glow pointer-events-none absolute -top-40 -left-40 size-[560px] rounded-full bg-[radial-gradient(circle,#cfdcff,transparent_68%)] opacity-60" />
      <span aria-hidden className="svc-glow pointer-events-none absolute -right-32 bottom-[-180px] size-[620px] rounded-full bg-[radial-gradient(circle,#bfe6ff,transparent_68%)] opacity-60 [animation-delay:-3s]" />
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgb(18_86_255/0.05)_0_1px,transparent_1px)] [background-size:90px_100%] [mask-image:linear-gradient(180deg,#000,transparent_70%)]" />

      <div className="container-x relative">
        <div className="grid grid-cols-1 items-center gap-8 pt-[104px] pb-12 sm:gap-10 sm:pt-[112px] lg:grid-cols-[1.02fr_.98fr] lg:gap-12 xl:gap-16 lg:pt-[150px] lg:pb-[92px]">
          {/* text */}
          <div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-left">
            <nav aria-label="Breadcrumb" style={after(0)} className="intro mb-5 text-[15px] leading-6 text-muted">
              <ol className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <li><Link href="/" className="hover:text-brand">Home</Link></li>
                <li aria-hidden>/</li>
                <li><Link href="/services" className="hover:text-brand">{s.labels.breadcrumbServices}</Link></li>
                <li aria-hidden>/</li>
                <li aria-current="page" className="font-semibold text-ink-black">{s.name}</li>
              </ol>
            </nav>

            <span style={after(120)} className="intro intro-pop mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/80 py-1.5 pr-4 pl-2 text-[15px] leading-6 font-semibold text-brand shadow-[0_6px_18px_-8px_rgb(18_86_255/0.4)] backdrop-blur">
              <span className="grid size-7 place-items-center rounded-full bg-brand text-[13px] text-white">{s.number}</span>
              {s.labels.heroBadge}
            </span>

            <SectionHeading heading={hero.heading} as="h1" size="h1" intro className="max-w-[640px]" />
            <p style={after(450)} className="intro text-lead-lg mt-5 max-w-[580px]">{hero.description}</p>

            <div style={after(600)} className="intro mt-7 flex w-full min-w-0 flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4 lg:mt-9 lg:justify-start">
              <Button href={`/contact?service=${encodeURIComponent(s.contactService)}`} arrow className="w-full min-w-0 justify-between sm:w-auto sm:justify-center">
                {s.labels.ctaLabel}
              </Button>
              <a
                href={withWhatsAppMessage(WHATSAPP_URL, `Hi Farukh, I visited your website and I am interested in your ${s.name} service. Please share the details.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[54px] w-full items-center justify-center gap-2 rounded-full sm:w-auto border border-brand/25 bg-white px-6 text-[18px] font-semibold text-brand transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-10px_rgb(18_86_255/0.5)]"
              >
                {s.labels.whatsappLabel}
              </a>
            </div>

            <dl className="mt-8 grid w-full max-w-[560px] grid-cols-3 gap-2.5 sm:mt-10 sm:gap-4 lg:mt-12">
              {hero.stats.map((st, i) => (
                <div key={st.label} style={after(750 + i * 110)} className={cn("intro min-w-0 border-brand/25 px-1 not-first:border-l sm:border-l-2 sm:px-0 sm:pl-4 sm:text-left")}>
                  <dt className="font-heading text-[16px] leading-[21px] font-bold [overflow-wrap:anywhere] text-brand sm:text-[24px] sm:leading-7">{st.value}</dt>
                  <dd className="mt-1 text-[13px] leading-[18px] text-muted sm:text-[15px] sm:leading-5">{st.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* picture */}
          <div className="relative mx-auto w-full min-w-0 max-w-[520px] px-3 py-10 sm:px-0 sm:py-14 lg:max-w-none lg:py-0">
            <div className="relative mx-auto aspect-square w-[78%] sm:w-[80%] lg:w-[76%] xl:w-[80%]">
              {/* rings + orbiting dot */}
              <span aria-hidden className="svc-spin absolute -inset-[6%] rounded-full border-2 border-dashed border-brand/30" />
              <span aria-hidden className="svc-spin-rev absolute -inset-[12%] rounded-full border border-brand/15 lg:-inset-[13%]" />
              <span aria-hidden className="svc-orbit absolute -inset-[6%]">
                <span className="absolute top-0 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_0_6px_rgb(18_86_255/0.18),0_0_24px_rgb(18_86_255/0.7)]" />
              </span>

              <div style={after(300)} className="intro intro-rise float-slow relative size-full overflow-hidden rounded-[32px] border-[6px] border-white bg-[#e9eefc] shadow-[0_40px_70px_-30px_rgb(17_24_60/0.45)]">
                <CmsImage image={hero.image} priority sizes="(min-width: 1024px) 40vw, 90vw" className="size-full object-cover" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-tr from-brand/25 via-transparent to-transparent" />
              </div>

              {/* chips (lg+: around the picture) */}
              {hero.chips.slice(0, 4).map((c, i) => (
                <span
                  key={c}
                  style={{ ...after(900 + i * 140), "--bob": `${-i * 1.2}s` } as React.CSSProperties}
                  className={cn("intro intro-pop chip-bob absolute hidden items-center gap-2 rounded-full border border-white/70 bg-white/85 py-2 pr-4 pl-2.5 text-[15px] leading-5 font-semibold whitespace-nowrap text-ink-black shadow-[0_18px_30px_-16px_rgb(17_24_60/0.35)] backdrop-blur lg:flex", spots[i])}
                >
                  <Tick />
                  {c}
                </span>
              ))}
            </div>
            {/* chips (phones/tablets: a tidy row under the picture) */}
            <ul className="mt-16 flex flex-wrap justify-center gap-2 sm:mt-20 sm:gap-2.5 lg:hidden">
              {hero.chips.slice(0, 4).map((c, i) => (
                <li key={c} style={after(800 + i * 100)} className="intro intro-pop flex items-center gap-2 rounded-full border border-white/70 bg-white py-1.5 pr-3.5 pl-2 text-[13px] leading-5 font-semibold text-ink-black shadow-[0_10px_20px_-12px_rgb(17_24_60/0.35)]">
                  <Tick />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
