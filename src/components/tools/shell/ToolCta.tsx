import Button from "@/components/common/Button";
import Container from "@/components/common/Container";
import { reveal } from "@/components/common/helper";

export default function ToolCta({ text, label }: { text: string; label: string }) {
  return (
    <section className="print-hide mt-10 pb-16 sm:pb-[clamp(4rem,8.33vw,7.5rem)]">
      <Container>
        <div {...reveal("card")} className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#e6e6e6] bg-white p-6 shadow-[0_18px_36px_-18px_rgb(15_23_42/0.12)] sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-[640px]">
            <h2 className="font-heading text-[22px] leading-[1.25] font-semibold text-ink">Need help with your filings?</h2>
            <p className="mt-1.5 text-[16px] leading-6 text-body">{text}</p>
          </div>
          <Button href="/contact" arrow size="md" className="shrink-0">
            {label || "Contact Me"}
          </Button>
        </div>
      </Container>
    </section>
  );
}
