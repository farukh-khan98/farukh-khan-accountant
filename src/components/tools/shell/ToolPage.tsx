import type { ReactNode } from "react";
import Container from "@/components/common/Container";
import JsonLd from "@/components/common/JsonLd";
import SectionHeading from "@/components/common/SectionHeading";
import { shareUrl } from "@/lib/share";
import { buildToolJsonLd } from "@/lib/tools/seo";
import type { ToolDoc } from "@/types/tools";
import RelatedTools from "./RelatedTools";
import ToolCta from "./ToolCta";
import ToolDisclaimer from "./ToolDisclaimer";
import ToolFaq from "./ToolFaq";
import ToolHero from "./ToolHero";

interface ToolPageProps {
  tool: ToolDoc;
  relatedTools: ToolDoc[];
  disclaimer: string;
  parentCrumb?: { name: string; path: string };
  children: ReactNode;
}

export default function ToolPage({ tool, relatedTools, disclaimer, parentCrumb, children }: ToolPageProps) {
  const chips = ["100% Free", "No Sign-up", tool.isFileTool ? "Your Data Stays In Your Browser" : "Runs In Your Browser"];
  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Free Tools", href: "/tools" }];
  if (parentCrumb) breadcrumbs.push({ label: parentCrumb.name, href: parentCrumb.path });
  breadcrumbs.push({ label: tool.title, href: undefined as unknown as string });

  const compactTitle = `${tool.heading.lead} ${tool.heading.accent}`.length > 26;

  return (
    <>
      <JsonLd data={buildToolJsonLd(tool, parentCrumb)} />
      <ToolHero
        heading={tool.heading}
        lead={tool.lead}
        breadcrumbs={breadcrumbs.map((b, i) => (i === breadcrumbs.length - 1 ? { label: b.label } : b))}
        chips={chips}
        badge={tool.badge}
        compactTitle={compactTitle}
        share={{ title: tool.title, url: shareUrl(`/tools/${tool.slug}`) }}
      />

      <section className="relative bg-canvas pb-14 sm:pb-16">
        <Container>{children}</Container>
      </section>

      <section className="print-hide defer-render relative mt-[var(--section-gap)]">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <div className="rounded-3xl border border-[#e6e6e6] bg-white p-6 shadow-[0_18px_16.1px_rgb(0_0_0/0.03)] sm:p-8">
              <SectionHeading heading={{ lead: "How It", accent: "Works" }} className="!text-[clamp(1.6rem,2.4vw,2.25rem)]" />
              <ol className="mt-6 flex flex-col gap-3.5">
                {tool.howItWorks.map((step, idx) => (
                  <li key={step} className="flex items-start gap-3.5 text-[16px] leading-6 text-body">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#e7eeff] font-heading text-xs font-semibold text-brand">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col gap-5">
              <div className="rounded-3xl border border-[#e6e6e6] bg-white p-6 shadow-[0_18px_16.1px_rgb(0_0_0/0.03)]">
                <h2 className="text-h4 text-ink">Formula & Rules</h2>
                <p className="mt-2.5 text-[15px] leading-6 text-body">{tool.formulaText}</p>
              </div>
              <div className="rounded-3xl border border-[#e6e6e6] bg-[#e8ebf3]/60 p-6">
                <h2 className="text-h4 text-ink">Worked Example</h2>
                <p className="mt-2.5 text-[15px] leading-6 text-body">{tool.workedExample}</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <ToolFaq items={tool.faqs} />
      <RelatedTools tools={relatedTools} />
      <ToolDisclaimer text={disclaimer} />
      <ToolCta text={tool.ctaText} label={tool.ctaLabel} />
    </>
  );
}
