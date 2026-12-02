import Image from "next/image";
import Button from "@/components/common/Button";
import { cn } from "@/components/common/helper";
import type { ExperienceCard } from "@/types/home";

const shell = "overflow-hidden rounded-2xl border border-[#e6e6e6] bg-white shadow-[0_16px_32px_-8px_rgb(15_23_42/0.18)]";

/** Education — 234x166: blue→white header (114px) + italic note. */
export function EducationCard({ card, className }: { card: ExperienceCard; className?: string }) {
  return (
    <article className={cn(shell, "relative w-full sm:w-[234px] md:max-xl:!w-full", className)}>
      <div className="px-3.5 pt-3.5 pb-9 bg-[linear-gradient(180deg,#0f4cc2_0%,#0a84ff_58%,#ffffff_100%)] sm:min-h-[114px]">
        <h3 className="font-heading text-[18px] leading-5 text-white">{card.title}</h3>
        <p className="mt-[5px] text-[16px] leading-[21px] font-semibold text-white">{card.subtitle}</p>
      </div>
      <p className="px-3.5 pb-4 text-[16px] leading-[21px] text-body italic">{card.description}</p>
    </article>
  );
}

/** Accountant — 283x207 frosted card. */
export function AccountantCard({ card, className }: { card: ExperienceCard; className?: string }) {
  return (
    <article className={cn(shell, "relative w-full sm:w-[283px] md:max-xl:!w-full", className)}>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,transparent_55%,rgb(18_86_255/0.07)_75%,transparent_90%)]" />
      <div className="relative p-4">
        <h3 className="font-heading text-[18px] leading-5 text-ink-black">{card.title}</h3>
        <p className="mt-[5px] text-[16px] leading-[21px] font-semibold text-brand-sky-text">{card.subtitle}</p>
        <p className="mt-6 text-[16px] leading-[21px] text-body italic">{card.description}</p>
      </div>
    </article>
  );
}

/** Head of Finance — 342x278: photo + role, italic summary, CTA. */
export function HeadOfFinanceCard({ card, className }: { card: ExperienceCard; className?: string }) {
  return (
    <article className={cn(shell, "@container relative w-full p-3 sm:w-[342px] md:max-xl:!w-full", className)}>
      <div className="flex flex-col gap-[10px] @[300px]:flex-row">
        {card.image ? (
          <div className="relative aspect-[153/116] w-[153px] max-w-full shrink-0 overflow-hidden rounded-lg">
            <Image src={card.image.src} alt={card.image.alt} fill sizes="153px" className="object-cover" />
          </div>
        ) : null}
        <div className="flex flex-col gap-[5px] @[300px]:pt-[27px]">
          <h3 className="font-heading text-[18px] leading-5 text-ink-black">{card.title}</h3>
          <p className="text-[14px] leading-[18px] font-semibold text-brand-sky-text">{card.subtitle}</p>
        </div>
      </div>
      <p className="mt-5 text-[14px] leading-[18px] text-body italic">{card.description}</p>
      {card.cta ? (
        <Button href={card.cta.href} className="mt-[17px] !h-[35px] !px-[13px] !text-[13px] !leading-5">
          {card.cta.label}
        </Button>
      ) : null}
    </article>
  );
}
