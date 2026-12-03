import Container from "@/components/common/Container";
import SectionHeading from "@/components/common/SectionHeading";
import type { ToolDoc } from "@/types/tools";
import ToolCard from "../hub/ToolCard";

export default function RelatedTools({ tools }: { tools: ToolDoc[] }) {
  if (!tools.length) return null;
  return (
    <section className="print-hide defer-render relative mt-[var(--section-gap)]">
      <Container>
        <SectionHeading heading={{ lead: "Related", accent: "Free Tools" }} />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.slice(0, 3).map((tool, i) => (
            <ToolCard key={tool.slug} tool={tool} index={i} />
          ))}
        </div>
      </Container>
    </section>
  );
}
