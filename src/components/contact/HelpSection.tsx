import CmsImage from "@/components/common/CmsImage";
import SectionHeading from "@/components/common/SectionHeading";
import { reveal } from "@/components/common/helper";
import { withWhatsAppMessage } from "@/lib/whatsapp";
import type { ContactData, HelpCard } from "@/types/home";

const card =
  "group relative flex h-full flex-col rounded-3xl border border-[#e6ebf5] bg-white px-6 pt-3.5 pb-6 lg:min-h-[294px] shadow-[0_16px_30px_-18px_rgb(17_24_60/0.22)] transition-[border-color,box-shadow,transform] duration-300 hover:border-brand hover:shadow-[0_22px_40px_-14px_rgb(18_86_255/0.32)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Card({ c }: { c: HelpCard }) {
  const body = (
    <>
      <div className="flex h-[134px] items-start">
        <CmsImage image={c.image} sizes="360px" quality={95} className="h-auto max-w-full" style={{ width: c.image.width / 2 }} />
      </div>
      <p className="mt-2 text-[16px] leading-6 font-normal text-[#555555]">{c.label}</p>
      <p className="mt-4 text-[16px] leading-6 font-medium text-[#0A1833] [overflow-wrap:anywhere]">{c.value}</p>
    </>
  );
  const external = c.href && /^https?:\/\//.test(c.href);
  return c.href ? (
    <a href={withWhatsAppMessage(c.href)} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={card}>
      {body}
    </a>
  ) : (
    <div className={card}>{body}</div>
  );
}

/** Figma "We're Here To Help!": a pale blue band with four white cards (illustration, grey label, value). The card under the pointer gets a blue outline and glow. */
export default function HelpSection({ data }: { data: ContactData["help"] }) {
  if (!data.cards.length) return null;
  return (
    <section className="bg-[#f2f7ff] py-14 lg:py-[77px]">
      <div className="container-x">
        <div className="mx-auto flex max-w-[700px] flex-col items-center text-center">
          <SectionHeading heading={data.heading} />
        </div>
        <ul className="mx-auto mt-10 grid max-w-[1138px] grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-[51px] lg:grid-cols-4 lg:gap-6">
          {data.cards.map((c, i) => (
            <li key={`${c.label}-${i}`} {...reveal("card", i * 110)}>
              <Card c={c} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
