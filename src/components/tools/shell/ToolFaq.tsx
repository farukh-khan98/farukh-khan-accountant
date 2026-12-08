import Container from "@/components/common/Container";
import FaqList from "@/components/common/FaqList";
import SectionHeading from "@/components/common/SectionHeading";
import { reveal } from "@/components/common/helper";
import type { ToolFaqItem } from "@/types/tools";

export default function ToolFaq({ items }: { items: ToolFaqItem[] }) {
  if (!items.length) return null;
  return (
    <section id="faq" className="print-hide defer-render relative mt-[var(--section-gap)]">
      <Container>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,380fr)_minmax(0,760fr)] lg:gap-x-12">
          <div>
            <SectionHeading heading={{ lead: "Frequently Asked", accent: "Questions" }} breakAfterLead />
            <p {...reveal("up", 250)} className="text-lead mt-4">Clear answers about how calculations work, rounding rules, and browser privacy.</p>
          </div>
          <FaqList items={items} />
        </div>
      </Container>
    </section>
  );
}
