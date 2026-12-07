import { PortableText, type PortableTextBlock, type PortableTextComponents } from "next-sanity";
import MediaImage from "@/components/common/MediaImage";
import { headingId, INTRO_ID } from "@/lib/insights";

interface BodyImage {
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
}

const para = "text-[17px] leading-[28px] text-[#565b6b] lg:text-[18px] lg:leading-[30px]";

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className={para}>{children}</p>,
    h2: ({ children, value }) => (
      <h2 id={headingId(value)} className="post-num font-heading scroll-mt-28 mt-8 lg:mt-[34px] text-[26px] leading-[34px] font-bold tracking-[-0.02em] text-ink-black lg:text-[34px] lg:leading-[42px]">
        {children}
      </h2>
    ),
    h2plain: ({ children, value }) => (
      <h2 id={headingId(value)} className="font-heading scroll-mt-28 mt-8 lg:mt-[34px] text-[26px] leading-[34px] font-bold tracking-[-0.02em] text-ink-black lg:text-[34px] lg:leading-[42px]">
        {children}
      </h2>
    ),
    h3: ({ children }) => <h3 className="font-heading mt-1 text-[17px] leading-[28px] font-bold tracking-[-0.01em] text-ink-black lg:text-[18px] lg:leading-[30px]">{children}</h3>,
    blockquote: ({ children }) => (
      <blockquote className="font-heading rounded-r-2xl border-l-4 border-brand bg-[#f4f7ff] px-6 py-4 text-[19px] leading-[28px] font-medium text-ink-black italic">{children}</blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className="ml-7 list-disc space-y-0 marker:text-[#444]">{children}</ul>,
    number: ({ children }) => <ol className="ml-7 list-decimal space-y-0 marker:text-[#444]">{children}</ol>,
  },
  listItem: {
    bullet: ({ children }) => <li className={`${para} pl-1`}>{children}</li>,
    number: ({ children }) => <li className={`${para} pl-1`}>{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-bold text-ink-black">{children}</strong>,
    link: ({ children, value }) => {
      const href = (value as { href?: string })?.href ?? "#";
      const external = /^https?:\/\//.test(href);
      return (
        <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="font-medium text-brand underline underline-offset-4 hover:opacity-80">
          {children}
        </a>
      );
    },
  },
  types: {
    mediaImage: ({ value }) => {
      const img = value as BodyImage;
      if (!img.src || !img.width || !img.height) return null;
      return (
        <figure className="my-2.5">
          <MediaImage image={{ src: img.src, alt: img.alt ?? "", width: img.width, height: img.height }} aspect="744 / 488" sizes="(min-width: 1024px) 744px, 92vw" className="rounded-2xl" />
        </figure>
      );
    },
    comparisonTable: ({ value }) => {
      const t = value as { leftHeading?: string; rightHeading?: string; rows?: Array<{ _key?: string; left?: string; right?: string }> };
      if (!t.rows?.length) return null;
      return (
        // Figma: gradient header (Britti 20/30 bold), #E7EEFF body (Inter Tight 16/24), a blurred divider line between the two columns
        <div className="my-1.5 overflow-hidden rounded-2xl bg-[#e7eeff]">
          <div className="grid grid-cols-[calc(57.1%-16px)_1fr] bg-[linear-gradient(180deg,#1256ff_0%,#0088ff_100%)] px-4 py-[13px] text-[16px] leading-6 font-bold text-white lg:grid-cols-[calc(57.1%-22px)_1fr] lg:px-[22px] lg:text-[20px] lg:leading-[30px]">
            <span className="font-heading">{t.leftHeading}</span>
            <span className="font-heading">{t.rightHeading}</span>
          </div>
          <div className="relative flex flex-col gap-5 px-4 py-6 lg:gap-[30px] lg:px-[22px] lg:py-[27px]">
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-[47.7%] w-[44px] -translate-x-1/2 bg-[url(/images/insights/table-divider.png)] bg-[length:100%_100%] bg-no-repeat lg:w-[60px]" />
            {t.rows.map((r, i) => (
              <div key={r._key ?? i} className="relative grid grid-cols-[calc(57.1%-16px)_1fr] text-[14px] leading-[22px] text-[#565b6b] lg:grid-cols-[calc(57.1%-22px)_1fr] lg:text-[16px] lg:leading-6">
                <span className="max-w-[76%]">{r.left}</span>
                <span>{r.right}</span>
              </div>
            ))}
          </div>
        </div>
      );
    },
    callout: ({ value }) => {
      const c = value as { title?: string; text?: string };
      return (
        <aside className="rounded-2xl border border-[#cfe0ff] bg-[#f4f8ff] p-5 lg:p-6">
          {c.title ? <p className="font-heading mb-1 text-[18px] leading-6 font-semibold text-brand">{c.title}</p> : null}
          <p className={para}>{c.text}</p>
        </aside>
      );
    },
  },
};

/** The article text. Numbered headings are counted by CSS (.post-num), and every heading gets an id for the table of contents. */
export default function ArticleBody({ body }: { body: PortableTextBlock[] }) {
  return (
    <div id={INTRO_ID} className="post-body flex scroll-mt-28 flex-col gap-2.5">
      <PortableText value={body} components={components} />
    </div>
  );
}
