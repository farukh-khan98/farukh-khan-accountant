"use client";

import { useMemo, useState } from "react";
import DateField from "@/components/tools/fields/DateField";
import MoneyField from "@/components/tools/fields/MoneyField";
import NumberField from "@/components/tools/fields/NumberField";
import RadioCards from "@/components/tools/fields/RadioCards";
import SelectField from "@/components/tools/fields/SelectField";
import DownloadExcelButton from "@/components/tools/result/DownloadExcelButton";
import ResultCard from "@/components/tools/result/ResultCard";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import {
  calculateCompaniesActSchedule,
  calculateItDepreciationSchedule,
} from "@/lib/tools/depreciation";
import { formatDmy } from "@/lib/tools/dateInput";
import { dateError, fyDateError, withinLimits } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";
import type { SheetExport } from "@/lib/tools/spreadsheetIo";
import { fyStartYearOf } from "@/lib/tools/today";
import { useToday } from "@/components/tools/fields/useToday";
import type { TaxConfig } from "@/types/tools";

const FY_LIMITS = { min: 2000, max: 2050, integer: true };
const YEARS_LIMITS = { min: 1, max: 20, integer: true };
const RESIDUAL_LIMITS = { min: 0, max: 90 };
/** The WDV rate comes from the residual value, so it cannot be zero */
const WDV_RESIDUAL_LIMITS = { min: 1, max: 90 };
const LIFE_LIMITS = { min: 1, max: 100, integer: true };
const OWN_LIFE = "own-life";
const ESTIMATE_NOTE = "Estimate only. Confirm the rates before you file or pay.";

export default function DepreciationCalculator({ taxConfig }: { taxConfig: TaxConfig }) {
  const { itBlocks, companiesActAssets, residualValuePercent } = taxConfig.depreciation;
  const [methodTab, setMethodTab] = useState<"it" | "companies">("it");

  // Income Tax Act state
  const [blockId, setBlockId] = useState(itBlocks[3]?.id ?? itBlocks[0]?.id ?? "plant-general");
  const [openingWdv, setOpeningWdv] = useState<number | null>(500000);
  const [addAmount, setAddAmount] = useState<number | null>(100000);
  const [deletions, setDeletions] = useState<number | null>(0);
  // null = not edited yet: this financial year, and an example date inside the chosen year
  const currentFyStart = fyStartYearOf(useToday());
  const [ownFyStart, setFyStartYear] = useState<number | null>(null);
  const fyStartYear = ownFyStart ?? currentFyStart;
  const [ownAddDate, setAddDate] = useState<string | null>(null);
  const addDate = ownAddDate ?? `${fyStartYear}-11-15`;
  const [itYears, setItYears] = useState(5);

  // Companies Act state
  const [assetId, setAssetId] = useState(companiesActAssets[2]?.id ?? companiesActAssets[0]?.id ?? "plant-general");
  const [ownLife, setOwnLife] = useState(10);
  const [cost, setCost] = useState<number | null>(500000);
  const [residualPct, setResidualPct] = useState(residualValuePercent);
  const [ownPurchaseDate, setPurchaseDate] = useState<string | null>(null);
  const purchaseDate = ownPurchaseDate ?? `${currentFyStart}-04-01`;
  const [caMethod, setCaMethod] = useState<"SLM" | "WDV">("SLM");

  const activeBlock = itBlocks.find((b) => b.id === blockId) ?? itBlocks[0];
  const listedAsset = companiesActAssets.find((a) => a.id === assetId) ?? companiesActAssets[0];
  const assetName = assetId === OWN_LIFE ? "Other asset" : (listedAsset?.name ?? "");
  const usefulLife = assetId === OWN_LIFE ? ownLife : (listedAsset?.usefulLifeYears ?? 0);
  const residualLimits = caMethod === "WDV" ? WDV_RESIDUAL_LIMITS : RESIDUAL_LIMITS;

  const fyValid = withinLimits(fyStartYear, FY_LIMITS);
  const addDateError = fyValid && addAmount && addAmount > 0 ? fyDateError(addDate, fyStartYear) : undefined;
  const itValid = fyValid && withinLimits(itYears, YEARS_LIMITS) && !addDateError;
  const caValid = withinLimits(residualPct, residualLimits) && withinLimits(usefulLife, LIFE_LIMITS) && !dateError(purchaseDate);
  const valid = methodTab === "it" ? itValid : caValid;

  const itRows = useMemo(() => {
    if (!activeBlock || !itValid) return [];
    return calculateItDepreciationSchedule({
      openingWdv: openingWdv ?? 0,
      ratePercent: activeBlock.rate,
      fyStartYear,
      additions: addAmount && addAmount > 0 ? [{ amount: addAmount, putToUseDate: addDate }] : [],
      deletions: deletions ?? 0,
      years: itYears,
      applyHalfRateRule: activeBlock.halfRateIfPutToUseLessThan180Days,
    });
  }, [activeBlock, itValid, openingWdv, fyStartYear, addAmount, addDate, deletions, itYears]);

  const caRows = useMemo(() => {
    if (!caValid || !cost || cost <= 0) return [];
    return calculateCompaniesActSchedule({
      cost,
      residualPercent: residualPct,
      usefulLifeYears: usefulLife,
      purchaseDate,
      method: caMethod,
    });
  }, [usefulLife, caValid, cost, residualPct, purchaseDate, caMethod]);

  const excessSale = itValid ? Math.max(0, (deletions ?? 0) - (openingWdv ?? 0) - (addAmount ?? 0)) : 0;
  const year1Dep = methodTab === "it" ? itRows[0]?.depreciation ?? 0 : caRows[0]?.depreciation ?? 0;
  const totalDep =
    methodTab === "it"
      ? itRows.reduce((s, r) => s + r.depreciation, 0)
      : caRows.reduce((s, r) => s + r.depreciation, 0);

  const scheduleSheets = (): SheetExport[] =>
    methodTab === "it"
      ? [
          {
            name: "Depreciation schedule",
            headers: ["Financial year", "Opening WDV", "Added (180 days or more)", "Added (under 180 days)", "Deletions", "Depreciation", "Closing WDV"],
            rows: itRows.map((r) => [r.fyLabel, r.openingWdv, r.additionsFullRate, r.additionsHalfRate, r.deletions, r.depreciation, r.closingWdv]),
            moneyColumns: [1, 2, 3, 4, 5, 6],
          },
          {
            name: "Details",
            headers: ["Detail", "Value"],
            rows: [
              ["Method", "Income Tax Act (block of assets, WDV)"],
              ["Block of assets", activeBlock?.name ?? ""],
              ["Rate", `${activeBlock?.rate ?? 0}%`],
              ["Opening WDV", formatINR(openingWdv ?? 0)],
              ["Additions in year 1", formatINR(addAmount ?? 0)],
              ...(addAmount ? [["Put-to-use date", formatDmy(addDate)]] : []),
              ["Deletions / sale proceeds", formatINR(deletions ?? 0)],
              [`Total depreciation (${itRows.length} years)`, formatINR(totalDep)],
              ["Note", ESTIMATE_NOTE],
            ],
            moneyColumns: [],
          },
        ]
      : [
          {
            name: "Depreciation schedule",
            headers: ["Financial year", "Days", "Opening NBV", "Depreciation", "Accumulated depreciation", "Closing NBV"],
            rows: caRows.map((r) => [r.fyLabel, r.daysInPeriod, r.openingNbv, r.depreciation, r.accumulatedDepreciation, r.closingNbv]),
            moneyColumns: [2, 3, 4, 5],
          },
          {
            name: "Details",
            headers: ["Detail", "Value"],
            rows: [
              ["Method", `Companies Act, ${caMethod === "SLM" ? "Straight Line (SLM)" : "Written Down Value (WDV)"}`],
              ["Asset class", assetName],
              ["Useful life", `${usefulLife} years`],
              ["Asset cost", formatINR(cost ?? 0)],
              ["Residual value", `${residualPct}%`],
              ["Purchase / put-to-use date", formatDmy(purchaseDate)],
              ["Total depreciation", formatINR(totalDep)],
              ["Note", ESTIMATE_NOTE],
            ],
            moneyColumns: [],
          },
        ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Depreciation method">
        <button
          type="button"
          role="tab"
          aria-selected={methodTab === "it"}
          onClick={() => setMethodTab("it")}
          className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition ${
            methodTab === "it" ? "bg-brand text-white" : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
          }`}
        >
          Income Tax Act (Block WDV)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={methodTab === "companies"}
          onClick={() => setMethodTab("companies")}
          className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition ${
            methodTab === "companies" ? "bg-brand text-white" : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
          }`}
        >
          Companies Act (SLM / WDV)
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:gap-8">
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          {methodTab === "it" ? (
            <div className="flex flex-col gap-5">
              <SelectField
                label="Block of Assets"
                value={blockId}
                onChange={setBlockId}
                options={itBlocks.map((b) => ({ value: b.id, label: `${b.name} (${b.rate}%)` }))}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyField label="Opening WDV" value={openingWdv} onChange={setOpeningWdv} />
                <MoneyField label="Deletions / Sale Proceeds" value={deletions} onChange={setDeletions} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyField label="Additions in Year 1" value={addAmount} onChange={setAddAmount} />
                <DateField
                  label="Put-to-Use Date (Year 1 Addition)"
                  value={addDate}
                  onChange={setAddDate}
                  error={addDateError}
                  hint="< 180 days in FY gets 50% of block rate"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField label="Starting FY (e.g. 2025)" value={fyStartYear} onChange={setFyStartYear} {...FY_LIMITS} />
                <NumberField label="Schedule Years" value={itYears} onChange={setItYears} {...YEARS_LIMITS} />
              </div>
              {excessSale > 0 ? (
                <p role="status" className="rounded-xl bg-[#fef3c7]/70 px-3.5 py-2.5 text-[13px] leading-5 text-[#92400e]">
                  The sale is {formatINR(excessSale)} more than the whole block. No depreciation is allowed, and this extra amount is a short-term capital gain.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <RadioCards
                label="Depreciation Method"
                value={caMethod}
                onChange={setCaMethod}
                options={[
                  { value: "SLM", label: "Straight Line (SLM)" },
                  { value: "WDV", label: "Written Down Value (WDV)" },
                ]}
              />
              <SelectField
                label="Asset Class (Schedule II Useful Life)"
                value={assetId}
                onChange={setAssetId}
                options={[
                  ...companiesActAssets.map((a) => ({ value: a.id, label: `${a.name} (${a.usefulLifeYears} yrs)` })),
                  { value: OWN_LIFE, label: "Other asset (enter its life)" },
                ]}
              />
              {assetId === OWN_LIFE ? (
                <NumberField label="Useful Life" value={ownLife} onChange={setOwnLife} {...LIFE_LIMITS} suffix="years" />
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyField label="Asset Cost" value={cost} onChange={setCost} />
                <NumberField label="Residual Value %" value={residualPct} onChange={setResidualPct} {...residualLimits} suffix="%" />
              </div>
              <DateField
                label="Purchase / Put-to-Use Date"
                value={purchaseDate}
                onChange={setPurchaseDate}
                error={dateError(purchaseDate)}
                hint="Year 1 is pro-rated by actual calendar days to 31 March."
              />
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24">
          <ResultCard
            title="Year 1 Depreciation"
            isEmpty={!valid}
            emptyMessage="Correct the highlighted fields to see the result."
            primaryValue={formatINR(year1Dep)}
            animateNumber={year1Dep}
            formatAnimated={(n) => formatINR(n)}
            primarySubtext={`Total schedule depreciation: ${formatINR(totalDep)}`}
            rows={
              methodTab === "it"
                ? [
                    { label: "Block Rate", value: `${activeBlock?.rate ?? 0}%` },
                    { label: "Year 1 Closing WDV", value: formatINR(itRows[0]?.closingWdv ?? 0), emphasize: true },
                    { label: `Total Depreciation (${itRows.length} yrs)`, value: formatINR(totalDep), tone: "brand" },
                  ]
                : [
                    { label: "Useful Life", value: `${usefulLife} years` },
                    { label: "Year 1 Days Pro-rata", value: `${caRows[0]?.daysInPeriod ?? 0} days` },
                    { label: "Year 1 Closing NBV", value: formatINR(caRows[0]?.closingNbv ?? 0), emphasize: true },
                    { label: "Total Depreciable Amount", value: formatINR(totalDep), tone: "brand" },
                  ]
            }
            copyText={`Year 1 Depreciation: ${formatINR(year1Dep)} | Total Schedule: ${formatINR(totalDep)}`}
            whatsappText={`Depreciation Estimate — Year 1: ${formatINR(year1Dep)}, Total: ${formatINR(totalDep)}`}
            footer={
              <div className="flex flex-col gap-3">
                <DownloadExcelButton
                  sheets={scheduleSheets}
                  fileName={methodTab === "it" ? "income-tax-depreciation-schedule.xlsx" : `companies-act-${caMethod.toLowerCase()}-schedule.xlsx`}
                  disabled={!valid || !(methodTab === "it" ? itRows : caRows).length}
                />
                <TaxConfigNote meta={taxConfig.meta} />
              </div>
            }
          />
        </div>
      </div>

      {/* Multi-year schedule table */}
      <div className="print-area rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.1)] sm:p-7">
        <h2 className="text-h4 text-ink">Year-by-Year Depreciation Schedule</h2>
        <div tabIndex={0} className="mt-4 overflow-x-auto rounded-2xl border border-[#eceef2]">
          {methodTab === "it" ? (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#f8f9fc] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Financial Year</th>
                  <th className="px-4 py-3 text-right">Opening WDV</th>
                  <th className="px-4 py-3 text-right">Add (&ge;180d)</th>
                  <th className="px-4 py-3 text-right">Add (&lt;180d)</th>
                  <th className="px-4 py-3 text-right">Deletions</th>
                  <th className="px-4 py-3 text-right">Depreciation</th>
                  <th className="px-4 py-3 text-right">Closing WDV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceef2]">
                {itRows.map((r) => (
                  <tr key={r.fyLabel}>
                    <td className="px-4 py-2.5 font-medium">{r.fyLabel}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.openingWdv)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.additionsFullRate)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.additionsHalfRate)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.deletions)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-brand tabular-nums">{formatINR(r.depreciation)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(r.closingWdv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#f8f9fc] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Financial Year</th>
                  <th className="px-4 py-3 text-right">Days</th>
                  <th className="px-4 py-3 text-right">Opening NBV</th>
                  <th className="px-4 py-3 text-right">Depreciation</th>
                  <th className="px-4 py-3 text-right">Accumulated</th>
                  <th className="px-4 py-3 text-right">Closing NBV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceef2]">
                {caRows.map((r) => (
                  <tr key={r.fyLabel}>
                    <td className="px-4 py-2.5 font-medium">{r.fyLabel}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.daysInPeriod}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.openingNbv)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-brand tabular-nums">{formatINR(r.depreciation)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.accumulatedDepreciation)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(r.closingNbv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
