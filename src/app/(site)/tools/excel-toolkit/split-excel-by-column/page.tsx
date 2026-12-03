import type { Metadata } from "next";
import { LazyExcelTool } from "@/components/tools/LazyToolLoader";
import ToolPage from "@/components/tools/shell/ToolPage";
import { buildToolMetadata } from "@/lib/tools/seo";
import { getSiteSettings, getTaxConfig, getTool, getToolsList } from "@/sanity/lib/fetch";

const SLUG = "excel-toolkit/split-excel-by-column";

export async function generateMetadata(): Promise<Metadata> {
  const [tool, site] = await Promise.all([getTool(SLUG), getSiteSettings()]);
  return buildToolMetadata(tool, site.seo.ogImage);
}

export default async function SplitExcelByColumnPage() {
  const [tool, allTools, taxConfig] = await Promise.all([getTool(SLUG), getToolsList(), getTaxConfig()]);
  const related = tool.relatedSlugs.map((s) => allTools.find((t) => t.slug === s)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <ToolPage
      tool={tool}
      relatedTools={related}
      disclaimer={taxConfig.disclaimer}
      parentCrumb={{ name: "Excel Clean-Up Toolkit", path: "/tools/excel-toolkit" }}
    >
      <LazyExcelTool mode="split" />
    </ToolPage>
  );
}
