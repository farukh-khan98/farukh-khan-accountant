"use client";

import { useToday } from "@/components/tools/fields/useToday";
import { formatDmy } from "@/lib/tools/dateInput";
import { getUpcomingComplianceMonths } from "@/lib/tools/dates";
import type { ComplianceDateEntry, ComplianceRule } from "@/types/tools";

/** This month and the next two, as plain text that search engines can read. */
export default function UpcomingMonths({ staticDates, rules }: { staticDates: ComplianceDateEntry[]; rules: ComplianceRule[] }) {
  const [year, month] = useToday().split("-").map(Number);

  return (
    <div className="print-hide mt-10 rounded-3xl border border-[#e6e6e6] bg-white p-6 sm:p-8">
      <h2 className="text-h4 text-ink">Upcoming 3 Months Compliance Summary</h2>
      <div className="mt-5 grid gap-6 md:grid-cols-3">
        {getUpcomingComplianceMonths(staticDates, rules, year, month, 3).map((m) => (
          <div key={m.label} className="rounded-2xl bg-[#f8f9fc] p-4">
            <h3 className="font-heading text-base font-semibold text-brand">{m.label}</h3>
            <ul className="mt-3 flex flex-col gap-2 text-xs leading-5 text-body">
              {m.entries.map((e) => (
                <li key={e.id} className="border-b border-[#eceef2] pb-1.5 last:border-0">
                  <strong className="text-ink-black">{formatDmy(e.extendedTo || e.dueDate)}:</strong> {e.title} ({e.form})
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
