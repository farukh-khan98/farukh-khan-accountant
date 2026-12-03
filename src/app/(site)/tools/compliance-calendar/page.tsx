import type { Metadata } from "next";
import ComplianceCalendar from "@/components/tools/compliance-calendar/ComplianceCalendar";
import ToolPage from "@/components/tools/shell/ToolPage";
import { defaultComplianceRules } from "@/data/tools";
import { getUpcomingComplianceMonths } from "@/lib/tools/dates";
import { buildToolMetadata } from "@/lib/tools/seo";
import { getComplianceDates, getSiteSettings, getTaxConfig, getTool, getToolsList } from "@/sanity/lib/fetch";

const SLUG = "compliance-calendar";
const INITIAL_YEAR = 2026;
const INITIAL_MONTH = 12;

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
  const upcomingMonths = getUpcomingComplianceMonths(staticDates, defaultComplianceRules, INITIAL_YEAR, INITIAL_MONTH, 3);

  return (
    <ToolPage tool={tool} relatedTools={related} disclaimer={taxConfig.disclaimer}>
      <ComplianceCalendar
        staticDates={staticDates}
        rules={defaultComplianceRules}
        initialYear={INITIAL_YEAR}
        initialMonth={INITIAL_MONTH}
      />

      {/* Indexable server-rendered summary of upcoming 3 months */}
      <div className="print-hide mt-10 rounded-3xl border border-[#e6e6e6] bg-white p-6 sm:p-8">
        <h2 className="text-h4 text-ink">Upcoming 3 Months Compliance Summary</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {upcomingMonths.map((m) => (
            <div key={m.label} className="rounded-2xl bg-[#f8f9fc] p-4">
              <h3 className="font-heading text-base font-semibold text-brand">{m.label}</h3>
              <ul className="mt-3 flex flex-col gap-2 text-xs leading-5 text-body">
                {m.entries.map((e) => (
                  <li key={e.id} className="border-b border-[#eceef2] pb-1.5 last:border-0">
                    <strong className="text-ink-black">{e.extendedTo || e.dueDate}:</strong> {e.title} ({e.form})
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </ToolPage>
  );
}
