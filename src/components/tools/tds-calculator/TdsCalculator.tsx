"use client";

import { useMemo, useState } from "react";
import { SearchIcon } from "@/components/common/Icons";
import MoneyField from "@/components/tools/fields/MoneyField";
import RadioCards from "@/components/tools/fields/RadioCards";
import SelectField from "@/components/tools/fields/SelectField";
import ResultCard from "@/components/tools/result/ResultCard";
import type { BreakdownRow } from "@/components/tools/result/BreakdownList";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import { formatINR } from "@/lib/tools/money";
import { calculateTds, searchTdsSections, type TdsPayeeType } from "@/lib/tools/tds";
import type { TaxConfig } from "@/types/tools";

export default function TdsCalculator({ taxConfig }: { taxConfig: TaxConfig }) {
  const [tab, setTab] = useState<"calculator" | "finder">("calculator");
  const [sectionCode, setSectionCode] = useState(taxConfig.tdsSections[0]?.code ?? "194J-PROF");
  const [payeeType, setPayeeType] = useState<TdsPayeeType>("individualHuf");
  const [amount, setAmount] = useState<number | null>(60000);
  const [alreadyPaid, setAlreadyPaid] = useState<number | null>(0);
  const [finderQuery, setFinderQuery] = useState("");

  const activeSection = useMemo(
    () => taxConfig.tdsSections.find((s) => s.code === sectionCode) ?? taxConfig.tdsSections[0],
    [taxConfig.tdsSections, sectionCode],
  );

  const sectionOptions = useMemo(
    () =>
      taxConfig.tdsSections.map((s) => ({
        value: s.code,
        label: s.nature,
        hint: `${s.oldSection} / ${s.newSection} · Threshold ${formatINR(s.threshold.amount, { decimals: 0 })}`,
      })),
    [taxConfig.tdsSections],
  );

  const result = useMemo(() => {
    if (!activeSection || amount === null || amount <= 0) return null;
    return calculateTds({
      section: activeSection,
      payeeType,
      paymentAmount: amount,
      alreadyPaidThisYear: alreadyPaid ?? 0,
    });
  }, [activeSection, payeeType, amount, alreadyPaid]);

  const finderMatches = useMemo(() => searchTdsSections(taxConfig.tdsSections, finderQuery), [taxConfig.tdsSections, finderQuery]);

  const breakdown: BreakdownRow[] = useMemo(() => {
    if (!result) return [];
    return [
      { label: "Section Reference", value: `${result.oldSection} / ${result.newSection}` },
      { label: "TDS Rate Applied", value: `${result.rateUsed}%`, tone: "brand" },
      {
        label: `Threshold (${result.thresholdBasis === "annualAggregate" ? "Annual Aggregate" : "Per Payment"})`,
        value: formatINR(result.thresholdAmount, { decimals: 0 }),
      },
      {
        label: "Threshold Status",
        value: result.thresholdCrossed ? "Crossed — TDS Applicable" : "Within Limit — Nil TDS",
        tone: result.thresholdCrossed ? "warning" : "success",
      },
      { label: "Taxable Base for TDS", value: formatINR(result.taxableBaseForTds) },
      { label: "TDS Deductible", value: formatINR(result.tdsAmount), emphasize: true, tone: "brand" },
      { label: "Net Payable to Party", value: formatINR(result.netPayable), emphasize: true },
      { label: "Deposit Due Rule", value: result.depositDue },
      { label: "Quarterly Return", value: result.returnForm },
    ];
  }, [result]);

  const summaryText = result
    ? `TDS Calculation (${activeSection.nature})\nSection: ${result.oldSection} / ${result.newSection}\nRate: ${result.rateUsed}%\nPayment: ${formatINR(
        amount ?? 0,
      )}\nTDS: ${formatINR(result.tdsAmount)}\nNet Payable: ${formatINR(result.netPayable)}`
    : "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="TDS tool views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "calculator"}
          onClick={() => setTab("calculator")}
          className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition ${
            tab === "calculator" ? "bg-brand text-white" : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
          }`}
        >
          TDS Calculator
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "finder"}
          onClick={() => setTab("finder")}
          className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition ${
            tab === "finder" ? "bg-brand text-white" : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
          }`}
        >
          TDS Section Finder
        </button>
      </div>

      {tab === "finder" ? (
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          <div className="relative mb-5">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={finderQuery}
              onChange={(e) => setFinderQuery(e.target.value)}
              placeholder="Search payment type (e.g. rent, consultant, contractor, commission, interest)..."
              aria-label="Search TDS sections"
              className="h-[52px] w-full rounded-2xl border border-[#e6e6e6] bg-canvas/40 pr-4 pl-11 text-[15px] outline-none focus:border-brand focus:bg-white"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#eceef2]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#f8f9fc] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Payment Nature</th>
                  <th className="px-4 py-3">Section (Old / New)</th>
                  <th className="px-4 py-3">Ind / HUF</th>
                  <th className="px-4 py-3">Co / Firm</th>
                  <th className="px-4 py-3">No PAN</th>
                  <th className="px-4 py-3">Threshold</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceef2]">
                {finderMatches.map((sec) => (
                  <tr key={sec.code} className="hover:bg-[#f5f7ff]/60">
                    <td className="px-4 py-3 font-medium text-ink-black">{sec.nature}</td>
                    <td className="px-4 py-3 text-body">
                      {sec.oldSection}
                      <div className="text-xs text-muted">{sec.newSection}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-brand">{sec.payeeRates.individualHuf}%</td>
                    <td className="px-4 py-3 font-semibold text-brand">{sec.payeeRates.company}%</td>
                    <td className="px-4 py-3">{sec.enforceMinNoPanRate ? Math.max(20, sec.payeeRates.noPan) : sec.payeeRates.noPan}%</td>
                    <td className="px-4 py-3">
                      {formatINR(sec.threshold.amount, { decimals: 0 })}
                      <div className="text-xs text-muted">{sec.threshold.basis === "annualAggregate" ? "Annual" : "Per payment"}</div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSectionCode(sec.code);
                          setTab("calculator");
                        }}
                        className="rounded-full bg-[#e7eeff] px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
                      >
                        Calculate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TaxConfigNote meta={taxConfig.meta} />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-8">
          <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
            <div className="flex flex-col gap-5">
              <SelectField
                label="Nature of Payment"
                value={sectionCode}
                onChange={setSectionCode}
                options={sectionOptions}
                searchable
              />

              <RadioCards
                label="Payee Category"
                value={payeeType}
                onChange={setPayeeType}
                columns={3}
                options={[
                  { value: "individualHuf", label: "Individual / HUF" },
                  { value: "company", label: "Company / Firm" },
                  { value: "noPan", label: "No PAN Provided" },
                ]}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyField label="Current Payment Amount" value={amount} onChange={setAmount} />
                <MoneyField
                  label="Already Paid This FY"
                  value={alreadyPaid}
                  onChange={setAlreadyPaid}
                  hint="Used for annual aggregate threshold checks"
                />
              </div>

              {result?.note ? (
                <div className="rounded-2xl bg-[#f8f9fc] px-4 py-3 text-sm leading-6 text-body">{result.note}</div>
              ) : null}

              <div className="rounded-2xl border border-[#eceef2] px-4 py-3 text-xs leading-5 text-muted">
                <strong className="text-ink-black">Scope & Certificates:</strong> Non-resident payments (Sec 195) are out of scope in this calculator. If the payee holds a valid Lower Deduction Certificate (Form 13), apply the TRACES-approved rate instead.
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <ResultCard
              title="TDS Deductible"
              primaryValue={result ? formatINR(result.tdsAmount) : "₹0.00"}
              animateNumber={result ? result.tdsAmount : null}
              formatAnimated={(n) => formatINR(n)}
              primarySubtext={
                result
                  ? `Net payable to vendor: ${formatINR(result.netPayable)} (${result.oldSection})`
                  : undefined
              }
              badges={
                result
                  ? [
                      { label: `${result.rateUsed}% Rate`, tone: "brand" },
                      ...(result.catchUpApplied ? [{ label: "Aggregate Catch-up", tone: "amber" as const }] : []),
                    ]
                  : []
              }
              rows={breakdown}
              copyText={summaryText}
              whatsappText={summaryText}
              isEmpty={!result}
              footer={<TaxConfigNote meta={taxConfig.meta} />}
            />
          </div>
        </div>
      )}
    </div>
  );
}
