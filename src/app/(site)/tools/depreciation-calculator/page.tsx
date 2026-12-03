import type { Metadata } from "next";
import DepreciationCalculator from "@/components/tools/depreciation-calculator/DepreciationCalculator";
import ToolPage from "@/components/tools/shell/ToolPage";
import { buildToolMetadata } from "@/lib/tools/seo";
import { getSiteSettings, getTaxConfig, getTool, getToolsList } from "@/sanity/lib/fetch";

const SLUG = "depreciation-calculator";

export async function generateMetadata(): Promise<Metadata> {
  const [tool, site] = await Promise.all([getTool(SLUG), getSiteSettings()]);
  return buildToolMetadata(tool, site.seo.ogImage);
}

export default async function DepreciationCalculatorPage() {
  const [tool, allTools, taxConfig] = await Promise.all([getTool(SLUG), getToolsList(), getTaxConfig()]);
  const related = tool.relatedSlugs.map((s) => allTools.find((t) => t.slug === s)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <ToolPage tool={tool} relatedTools={related} disclaimer={taxConfig.disclaimer}>
      <DepreciationCalculator taxConfig={taxConfig} />
    </ToolPage>
  );
}
