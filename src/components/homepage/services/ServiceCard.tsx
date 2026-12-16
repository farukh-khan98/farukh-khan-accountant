import Link from "next/link";
import MediaImage from "@/components/common/MediaImage";
import type { ServiceItem } from "@/types/home";

/** Homepage card titles are short ("GST"); map them to the matching service page. */
const slugByTitle: Record<string, string> = {
  "income tax": "income-tax-return-filing",
  gst: "gst-registration-and-return-filing",
  tds: "tds-return-filing",
  bookkeeping: "bookkeeping-services",
  "accounts payable": "accounts-payable-services",
  "accounts receivable": "accounts-receivable-services",
};

function hrefFor(title: string, services: { name: string; slug: string }[]) {
  const key = title.trim().toLowerCase();
  const slug = services.find((s) => s.name.trim().toLowerCase() === key)?.slug ?? slugByTitle[key];
  return slug && services.some((p) => p.slug === slug) ? `/services/${slug}` : "/services";
}

/**
 * 292x406 card, 15px padding, image 262x255 (r16), title Britti 20/20, copy Inter 16/24.
 * Inactive: 0 18 16.1 rgba(0,0,0,.03). Active (via slider wrapper `group-data-[active=true]`):
 * navy gradient, 0 12 30.8 rgba(1,1,1,.08) and a blurred #0088ff glow under the image.
 * Cards left of the active one are hidden, so no slice of them shows at the slider's clipped left edge.
 * They fade out, but come back instantly.
 */
export default function ServiceCard({ item, services }: { item: ServiceItem; services: { name: string; slug: string }[] }) {
  return (
    <article className="relative flex min-h-[406px] w-[292px] flex-col overflow-hidden rounded-2xl border border-[#e6e6e6] bg-white p-[15px] text-ink-black shadow-[0_18px_16.1px_rgb(0_0_0/0.03)] transition-[background-color,border-color,color,box-shadow] duration-300 group-data-[before=true]:opacity-0 group-data-[before=true]:transition-all group-data-[active=true]:border-[#0f172a]/10 group-data-[active=true]:bg-[linear-gradient(180deg,#153689_0%,#050e23_100%)] group-data-[active=true]:text-white group-data-[active=true]:shadow-[0_12px_30.8px_rgb(1_1_1/0.08)]">
      <span
        aria-hidden
        className="pointer-events-none absolute top-[255px] left-[164px] h-[19px] w-[115px] rounded-full bg-[#0088ff] opacity-0 blur-[20px] transition-opacity duration-300 group-data-[active=true]:opacity-100"
      />
      <MediaImage image={item.image} aspect="262 / 255" sizes="262px" className="relative rounded-2xl" />
      <h3 className="font-heading mt-[19px] text-[20px] leading-5 font-semibold">
        <Link href={hrefFor(item.title, services)} draggable={false} className="after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:outline-none">
          {item.title}
          <span className="sr-only"> — view service details</span>
        </Link>
      </h3>
      <p className="relative mt-3 text-[16px] leading-6 opacity-80">{item.text}</p>
    </article>
  );
}
