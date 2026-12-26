import type { Metadata } from "next";
import ComplianceCalendar from "@/components/tools/compliance-calendar/ComplianceCalendar";
import UpcomingMonths from "@/components/tools/compliance-calendar/UpcomingMonths";
import ToolPage from "@/components/tools/shell/ToolPage";
import { COMPLIANCE_FY_STARTS, defaultComplianceRules } from "@/data/tools";
import { buildToolMetadata } from "@/lib/tools/seo";
import { getComplianceDates, getSiteSettings, getTaxConfig, getTool, getToolsList } from "@/sanity/lib/fetch";

const SLUG = "compliance-calendar";

export async function generateMetadata(): Promise<Metadata> {
  const [tool, site] = await Promise.all([getTool(SLUG), getSiteSettings()]);
  return buildToolMetadata(tool, site.seo.ogImage);
}

export default async function ComplianceCalendarPage() {
  const [tool, allTools, taxConfig, staticDates] = await Promise.all([
    getTool(SLUG),
    getToolsList(),
    getTaxConfig(),
    getComplianceDates(),
  ]);
  const related = tool.relatedSlugs.map((s) => allTools.find((t) => t.slug === s)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <ToolPage tool={tool} relatedTools={related} disclaimer={taxConfig.disclaimer}>
      <ComplianceCalendar staticDates={staticDates} rules={defaultComplianceRules} fyStarts={COMPLIANCE_FY_STARTS} />
      <UpcomingMonths staticDates={staticDates} rules={defaultComplianceRules} />
    </ToolPage>
  );
}
