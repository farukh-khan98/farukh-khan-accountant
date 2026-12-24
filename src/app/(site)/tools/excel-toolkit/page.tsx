import type { Metadata } from "next";
import ToolCard from "@/components/tools/hub/ToolCard";
import ToolPage from "@/components/tools/shell/ToolPage";
import { buildToolMetadata } from "@/lib/tools/seo";
import { getSiteSettings, getTaxConfig, getTool, getToolsList } from "@/sanity/lib/fetch";

const SLUG = "excel-toolkit";
const SUB_SLUGS = [
  "excel-toolkit/merge-excel-files",
  "excel-toolkit/split-excel-by-column",
  "excel-toolkit/remove-duplicates",
  "excel-toolkit/fix-dates-and-numbers",
  "excel-toolkit/trim-and-clean-text",
];

export async function generateMetadata(): Promise<Metadata> {
  const [tool, site] = await Promise.all([getTool(SLUG), getSiteSettings()]);
  return buildToolMetadata(tool, site.seo.ogImage);
}

export default async function ExcelToolkitPage() {
  const [tool, allTools, taxConfig] = await Promise.all([getTool(SLUG), getToolsList(), getTaxConfig()]);
  const subTools = SUB_SLUGS.map((s) => allTools.find((t) => t.slug === s)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const related = tool.relatedSlugs.map((s) => allTools.find((t) => t.slug === s)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <ToolPage tool={tool} relatedTools={related} disclaimer={taxConfig.disclaimer}>
      <h2 className="sr-only">Excel tools</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {subTools.map((sub, i) => (
          <ToolCard key={sub.slug} tool={sub} index={i} />
        ))}
      </div>
    </ToolPage>
  );
}
