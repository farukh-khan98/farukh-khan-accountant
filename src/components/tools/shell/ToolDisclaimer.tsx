import Container from "@/components/common/Container";

export default function ToolDisclaimer({ text }: { text: string }) {
  return (
    <section className="print-hide mt-12">
      <Container>
        <div className="rounded-2xl border border-[#e6e6e6] bg-[#f8f9fc] px-5 py-4 text-sm leading-6 text-muted">
          <strong className="font-semibold text-ink-black">Disclaimer: </strong>
          {text}
        </div>
      </Container>
    </section>
  );
}
