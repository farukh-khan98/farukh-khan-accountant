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
        <div className="my-1.5 overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#eaf0ff,#e3ebff)]">
          <div className="grid grid-cols-2 gap-4 bg-[linear-gradient(90deg,#1256ff,#0088ff)] px-4 py-3.5 text-[16px] leading-6 font-bold text-white lg:gap-10 lg:px-[22px] lg:py-[18px] lg:text-[18px]">
            <span>{t.leftHeading}</span>
            <span>{t.rightHeading}</span>
          </div>
          <div className="flex flex-col gap-5 px-4 py-6 lg:gap-[30px] lg:px-[22px] lg:py-[28px]">
            {t.rows.map((r, i) => (
              <div key={r._key ?? i} className="grid grid-cols-2 gap-4 text-[14px] leading-[22px] text-[#565b6b] lg:gap-10 lg:text-[16px]">
                <span>{r.left}</span>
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
