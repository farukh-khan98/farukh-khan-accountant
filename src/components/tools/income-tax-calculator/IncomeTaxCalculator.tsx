"use client";

import { useMemo, useState } from "react";
import MoneyField from "@/components/tools/fields/MoneyField";
import RadioCards from "@/components/tools/fields/RadioCards";
import SelectField from "@/components/tools/fields/SelectField";
import BreakdownList from "@/components/tools/result/BreakdownList";
import CopyButton from "@/components/tools/result/CopyButton";
import PrintButton from "@/components/tools/result/PrintButton";
import ShareWhatsApp from "@/components/tools/result/ShareWhatsApp";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import { calculateIncomeTax, type AgeBracketId, type RegimeTaxBreakdown } from "@/lib/tools/incomeTax";
import { hraMetroCities } from "@/lib/tools/salary";
import { formatINR } from "@/lib/tools/money";
import { fyName, fyStartYearOf } from "@/lib/tools/today";
import { useToday } from "@/components/tools/fields/useToday";
import type { TaxConfig } from "@/types/tools";

function RegimeColumn({
  data,
  isWinner,
}: {
  data: RegimeTaxBreakdown;
  isWinner: boolean;
}) {
  const title = data.regime === "new" ? "New Tax Regime" : "Old Tax Regime";
  return (
    <div
      className={`rounded-3xl border bg-white p-5 shadow-[0_18px_36px_-18px_rgb(15_23_42/0.12)] sm:p-6 ${
        isWinner ? "border-brand ring-2 ring-brand/15" : "border-[#e6e6e6]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-lg font-semibold text-ink">{title}</h3>
        {isWinner ? (
          <span className="rounded-full bg-[#e6f7ef] px-3 py-1 text-xs font-semibold text-[#00703d]">
            Lower Tax
          </span>
        ) : null}
      </div>

      <div className="mt-3 font-heading text-[32px] leading-tight font-semibold text-brand tabular-nums">
        {formatINR(data.totalTax, { decimals: 0 })}
      </div>
      <p className="mt-1 text-xs text-muted">Effective tax rate: {data.effectiveRatePercent}%</p>

      <div className="mt-5 border-t border-[#eceef2] pt-4">
        <BreakdownList
          rows={[
            { label: "Gross Income", value: formatINR(data.grossIncome, { decimals: 0 }) },
            { label: "Standard Deduction", value: `-${formatINR(data.standardDeduction, { decimals: 0 })}` },
            ...(data.hraExemption > 0
              ? [{ label: "HRA Exemption", value: `-${formatINR(data.hraExemption, { decimals: 0 })}` }]
              : []),
            ...(data.otherDeductions > 0
              ? [{ label: "Chapter VI-A & Other Deductions", value: `-${formatINR(data.otherDeductions, { decimals: 0 })}` }]
              : []),
            { label: "Taxable Income", value: formatINR(data.taxableIncome, { decimals: 0 }), emphasize: true },
            { label: "Tax Before Rebate", value: formatINR(data.slabTax) },
            ...(data.rebate > 0 ? [{ label: "Rebate (87A)", value: `-${formatINR(data.rebate)}`, tone: "success" as const }] : []),
            ...(data.marginalReliefOnRebate > 0
              ? [{ label: "Marginal Relief (Rebate)", value: `-${formatINR(data.marginalReliefOnRebate)}`, tone: "success" as const }]
              : []),
            ...(data.surcharge > 0 ? [{ label: "Surcharge", value: formatINR(data.surcharge) }] : []),
            { label: "Health & Education Cess", value: formatINR(data.cess) },
            { label: "Total Tax Payable", value: formatINR(data.totalTax, { decimals: 0 }), emphasize: true, tone: "brand" },
          ]}
        />
      </div>

      <details className="mt-4 rounded-2xl bg-[#f8f9fc] p-3 text-sm">
        <summary className="cursor-pointer font-medium text-ink-black">View slab-wise breakdown</summary>
        <table className="mt-3 w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#e6e6e6] text-muted">
              <th className="py-1.5">Slab</th>
              <th className="py-1.5 text-right">Rate</th>
              <th className="py-1.5 text-right">Tax</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eceef2]">
            {data.slabBreakdown.map((s) => (
              <tr key={s.rangeLabel}>
                <td className="py-1.5">{s.rangeLabel}</td>
                <td className="py-1.5 text-right">{s.rate}%</td>
                <td className="py-1.5 text-right tabular-nums">{formatINR(s.tax)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export default function IncomeTaxCalculator({ taxConfig }: { taxConfig: TaxConfig }) {
  const years = taxConfig.incomeTaxYears;
  // null = not chosen yet: today's financial year, or the latest one we have rates for
  const [chosenFy, setSelectedFy] = useState<string | null>(null);
  const currentFy = fyName(fyStartYearOf(useToday()));
  const selectedFy = chosenFy ?? years.find((y) => y.fy === currentFy)?.fy ?? years[years.length - 1]?.fy ?? "";
  const [ageBracket, setAgeBracket] = useState<AgeBracketId>("below60");
  const [grossSalary, setGrossSalary] = useState<number | null>(1500000);
  const [otherIncome, setOtherIncome] = useState<number | null>(0);

  // Deductions
  const [sec80C, setSec80C] = useState<number | null>(150000);
  const [sec80D, setSec80D] = useState<number | null>(25000);
  const [nps80CCD1B, setNps80CCD1B] = useState<number | null>(0);
  const [employerNps80CCD2, setEmployerNps80CCD2] = useState<number | null>(0);
  const [homeLoan24b, setHomeLoan24b] = useState<number | null>(0);

  // HRA
  const [showHra, setShowHra] = useState(false);
  const [basicSalary, setBasicSalary] = useState<number | null>(600000);
  const [hraReceived, setHraReceived] = useState<number | null>(240000);
  const [rentPaid, setRentPaid] = useState<number | null>(180000);
  const [isMetro, setIsMetro] = useState<"metro" | "nonMetro">("nonMetro");

  const yearConfig = useMemo(() => years.find((y) => y.fy === selectedFy) ?? years[0], [years, selectedFy]);

  const result = useMemo(() => {
    if (!yearConfig) return null;
    return calculateIncomeTax({
      yearConfig,
      ageBracket,
      grossSalary: grossSalary ?? 0,
      otherIncome: otherIncome ?? 0,
      sec80C: sec80C ?? 0,
      sec80D: sec80D ?? 0,
      sec80CCD1B: nps80CCD1B ?? 0,
      employerNps80CCD2: employerNps80CCD2 ?? 0,
      basicPlusDa: basicSalary ?? 0,
      homeLoanInterest24b: homeLoan24b ?? 0,
      hra: showHra
        ? {
            basicSalary: basicSalary ?? 0,
            hraReceived: hraReceived ?? 0,
            rentPaid: rentPaid ?? 0,
            isMetro: isMetro === "metro",
          }
        : undefined,
    });
  }, [
    yearConfig,
    ageBracket,
    grossSalary,
    otherIncome,
    sec80C,
    sec80D,
    nps80CCD1B,
    employerNps80CCD2,
    homeLoan24b,
    showHra,
    basicSalary,
    hraReceived,
    rentPaid,
    isMetro,
  ]);

  const newNpsPercent = yearConfig.newRegime.employerNpsPercent;
  const oldNpsPercent = yearConfig.oldRegime.employerNpsPercent;

  const summaryText = result
    ? `Income Tax Comparison (${yearConfig.label})\nGross Income: ${formatINR(result.newRegime.grossIncome, {
        decimals: 0,
      })}\nNew Regime Tax: ${formatINR(result.newRegime.totalTax, { decimals: 0 })}\nOld Regime Tax: ${formatINR(
        result.oldRegime.totalTax,
        { decimals: 0 },
      )}\nRecommendation: ${
        result.recommended === "equal"
          ? "Both regimes result in the same tax"
          : `${result.recommended === "new" ? "New" : "Old"} Regime saves ${formatINR(result.savings, { decimals: 0 })}`
      }`
    : "";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)] lg:gap-8">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Financial Year"
              value={selectedFy}
              onChange={setSelectedFy}
              options={years.map((y) => ({ value: y.fy, label: y.label }))}
            />
            <SelectField
              label="Age Bracket (Old Regime)"
              value={ageBracket}
              onChange={(v) => setAgeBracket(v as AgeBracketId)}
              options={
                yearConfig?.oldRegime.ageBrackets.map((b) => ({ value: b.id, label: b.label })) ?? []
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField label="Gross Annual Salary" value={grossSalary} onChange={setGrossSalary} />
            <MoneyField label="Other Income (Interest, Freelance)" value={otherIncome} onChange={setOtherIncome} />
          </div>

          <div className="rounded-2xl border border-[#eceef2] bg-[#f8f9fc] p-4">
            <h2 className="text-sm font-semibold tracking-wide text-ink-black uppercase">
              Deductions (Primarily Old Regime)
            </h2>
            <p className="mt-1 text-xs text-muted">
              Standard deduction ({formatINR(yearConfig.newRegime.standardDeduction, { decimals: 0 })} New /{" "}
              {formatINR(yearConfig.oldRegime.standardDeduction, { decimals: 0 })} Old) is applied automatically to salary.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <MoneyField
                label={`80C (Max ${formatINR(yearConfig.oldRegime.deductionLimits.sec80C, { decimals: 0 })})`}
                value={sec80C}
                onChange={setSec80C}
              />
              <MoneyField
                label={`80D Health Insurance`}
                value={sec80D}
                onChange={setSec80D}
              />
              <MoneyField label="80CCD(1B) Self NPS" value={nps80CCD1B} onChange={setNps80CCD1B} />
              <MoneyField
                label="24(b) Home Loan Interest"
                value={homeLoan24b}
                onChange={setHomeLoan24b}
              />
              <MoneyField
                label="Annual Basic Salary + DA"
                value={basicSalary}
                onChange={setBasicSalary}
                hint="Sets the limit for employer NPS and HRA"
              />
              <MoneyField
                label="80CCD(2) Employer NPS (Both Regimes)"
                value={employerNps80CCD2}
                onChange={setEmployerNps80CCD2}
                hint={`Up to ${newNpsPercent}% of Basic + DA (New), ${oldNpsPercent}% (Old)`}
              />
            </div>
            {result && (employerNps80CCD2 ?? 0) > Math.min(result.employerNpsAllowed.new, result.employerNpsAllowed.old) ? (
              <p role="status" className="mt-3 rounded-xl bg-[#fef3c7]/70 px-3.5 py-2.5 text-[13px] leading-5 text-[#92400e]">
                Employer NPS is above the limit. Counted here: {formatINR(result.employerNpsAllowed.new, { decimals: 0 })} in the New
                Regime ({newNpsPercent}% of Basic + DA) and {formatINR(result.employerNpsAllowed.old, { decimals: 0 })} in the Old Regime (
                {oldNpsPercent}%). Government employees may get a higher Old Regime limit.
              </p>
            ) : null}

            <div className="mt-4 border-t border-[#e6e6e6] pt-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-black">
                <input
                  type="checkbox"
                  checked={showHra}
                  onChange={(e) => setShowHra(e.target.checked)}
                />
                <span>Include HRA Exemption (Old Regime)</span>
              </label>
              {showHra ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <MoneyField label="Annual HRA Received" value={hraReceived} onChange={setHraReceived} />
                  <MoneyField label="Annual Rent Paid" value={rentPaid} onChange={setRentPaid} />
                  <RadioCards
                    label="City Type"
                    value={isMetro}
                    onChange={setIsMetro}
                    options={[
                      { value: "nonMetro", label: "Any other city (40%)" },
                      { value: "metro", label: "50% city", sublabel: hraMetroCities(selectedFy) },
                    ]}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="print-area flex flex-col gap-5">
        {result ? (
          <>
            <div
              role="status"
              aria-live="polite"
              className="rounded-3xl border border-brand/30 bg-[#e7eeff]/75 p-5 text-ink-black sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold tracking-wide text-brand uppercase">Comparison Summary</span>
                  <h2 className="mt-1 font-heading text-2xl font-semibold text-ink">
                    {result.newRegime.grossIncome <= 0
                      ? "Enter your salary or other income"
                      : result.recommended === "equal"
                      ? "Both regimes give the same tax"
                      : `Better for you: ${result.recommended === "new" ? "New Regime" : "Old Regime"} — saves ${formatINR(
                          result.savings,
                          { decimals: 0 },
                        )}`}
                  </h2>
                </div>
                <div className="print-hide flex flex-wrap gap-2">
                  <CopyButton text={summaryText} />
                  <ShareWhatsApp text={summaryText} />
                  <PrintButton />
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
              <RegimeColumn data={result.newRegime} isWinner={result.recommended === "new"} />
              <RegimeColumn data={result.oldRegime} isWinner={result.recommended === "old"} />
            </div>

            <div className="rounded-2xl border border-[#e6e6e6] bg-white p-5">
              <TaxConfigNote meta={taxConfig.meta} />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
