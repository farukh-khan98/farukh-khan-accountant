import Link from "next/link";
import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import { reveal } from "@/components/common/helper";
import { ArrowRightIcon } from "@/components/common/Icons";
import type { ServicePageData } from "@/types/services";
import type { ToolDoc } from "@/types/tools";

const Check = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0" fill="none">
    <circle cx="10" cy="10" r="10" fill="#1256ff" fillOpacity=".12" />
    <path d="m5.6 10.4 2.7 2.7 5.4-5.8" stroke="#1256ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Overview: the story on the left, "who this is for" card on the right. */
export function ServiceOverview({ s }: { s: ServicePageData }) {
  const o = s.overview;
  return (
    <section id="overview" className="relative mt-[var(--section-gap)] scroll-mt-24">
      <Container>
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
          <div className="text-center lg:text-left">
            <SectionHeading heading={o.heading} />
            <div className="mt-5 space-y-4">
              {o.paragraphs.map((p, i) => (
                <p key={i} {...reveal("up", 150 + i * 120)} className="text-lead">{p}</p>
              ))}
            </div>
          </div>
          <aside {...reveal("card", 200)} className="relative overflow-hidden rounded-[28px] border border-[#dfe7fb] bg-gradient-to-br from-white to-[#eef3ff] p-7 shadow-[0_30px_50px_-30px_rgb(18_86_255/0.35)] lg:p-9">
            <span aria-hidden className="absolute -top-16 -right-16 size-44 rounded-full bg-brand/10" />
            <h3 className="font-heading relative text-[24px] leading-8 font-bold text-ink-black">{o.whoForHeading}</h3>
            <ul className="relative mt-5 space-y-3.5">
              {o.whoFor.map((w) => (
                <li key={w} className="flex gap-3 text-[17px] leading-[26px] text-ink-black/85"><Check />{w}</li>
              ))}
            </ul>
          </aside>
        </div>
      </Container>
    </section>
  );
}

/** What's included: numbered cards that lift on hover. */
export function ServiceIncluded({ s }: { s: ServicePageData }) {
  const d = s.included;
  return (
    <section id="included" className="mt-[var(--section-gap)] scroll-mt-24">
      <Container>
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={d.heading} />
          <p {...reveal("up", 250)} className="text-lead">{d.description}</p>
        </div>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-6">
          {d.items.map((it, i) => (
            <li key={it.title} {...reveal("up", (i % 3) * 120)} className="h-full">
              {/* the hover lift lives on this inner box, so it never competes with the scroll-in animation on the <li> */}
              <div className="group relative h-full overflow-hidden rounded-[24px] border border-[#e3e9f8] bg-white p-6 transition-[translate,box-shadow,border-color] duration-500 ease-out hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_28px_44px_-26px_rgb(18_86_255/0.45)] sm:p-7">
                <span aria-hidden className="absolute -right-10 -bottom-10 size-32 rounded-full bg-brand/5 transition-transform duration-700 ease-out group-hover:scale-150" />
                <span className="font-heading relative grid size-12 place-items-center rounded-2xl bg-brand text-[18px] font-bold text-white shadow-[0_10px_20px_-8px_rgb(18_86_255/0.7)]">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-heading relative mt-5 text-[21px] leading-7 font-bold text-ink-black">{it.title}</h3>
                <p className="relative mt-2 text-[16px] leading-[25px] text-ink-black/75">{it.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** Documents checklist plus the free tools that help. */
export function ServiceDocuments({ s, tools }: { s: ServicePageData; tools: ToolDoc[] }) {
  const d = s.documents;
  return (
    <section id="documents" className="mt-[var(--section-gap)] scroll-mt-24">
      <Container>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <div className="text-center lg:text-left">
              <SectionHeading heading={d.heading} />
              <p {...reveal("up", 200)} className="text-lead mt-4">{d.description}</p>
            </div>
            <ul className="mt-6 space-y-3.5">
              {d.items.map((it, i) => (
                <li key={it} {...reveal("left", i * 90)} className="flex gap-3 text-[17px] leading-[26px] text-ink-black/85"><Check />{it}</li>
              ))}
            </ul>
            <p {...reveal("up", 300)} className="mt-6 rounded-2xl bg-[#f3f6ff] px-5 py-4 text-[15px] leading-[23px] text-muted">{d.note}</p>
          </div>
          {tools.length ? (
            <div {...reveal("card", 150)} className="rounded-[28px] bg-[#153689] p-5 sm:p-6 md:p-7 text-white lg:p-9">
              <h3 className="font-heading text-[24px] leading-8 font-bold">Free tools that help</h3>
              <p className="mt-2 text-[16px] leading-[25px] text-white/75">Quick, no-login calculators from this site.</p>
              <ul className="mt-5 space-y-3">
                {tools.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/tools/${t.slug}`} className="group flex items-center justify-between gap-4 rounded-2xl bg-white/10 px-5 py-4 transition-colors hover:bg-white/20">
                      <span>
                        <span className="font-heading block text-[18px] leading-6 font-semibold">{t.title}</span>
                        <span className="mt-0.5 block text-[14px] leading-5 text-white/70">{t.shortDescription}</span>
                      </span>
                      <ArrowRightIcon className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/** Links to the other service pages (also helps visitors and search engines move around). */
export function OtherServices({ current, all }: { current: string; all: ServicePageData[] }) {
  const others = all.filter((x) => x.slug !== current);
  return (
    <section id="other-services" className="mt-[var(--section-gap)] scroll-mt-24">
      <Container>
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3.5 text-center">
          <SectionHeading heading={{ lead: "Explore Other", accent: "Services." }} />
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {others.map((x, i) => (
            <li key={x.slug} {...reveal("up", i * 90)}>
              <Link href={`/services/${x.slug}`} className="group flex h-full flex-col rounded-[22px] border border-[#e3e9f8] bg-white p-5 transition-[translate,box-shadow] duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_24px_40px_-26px_rgb(18_86_255/0.45)]">
                <span className="font-heading text-[14px] font-bold text-brand">{x.number}</span>
                <span className="font-heading mt-1 text-[19px] leading-6 font-bold text-ink-black">{x.name}</span>
                <span className="mt-2 grow text-[15px] leading-[22px] text-ink-black/70">{x.hero.description.split(",")[0]}.</span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand">Learn more <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
