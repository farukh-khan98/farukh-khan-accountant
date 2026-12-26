"use client";

import { useMemo, useState } from "react";
import MoneyField from "@/components/tools/fields/MoneyField";
import NumberField from "@/components/tools/fields/NumberField";
import RadioCards from "@/components/tools/fields/RadioCards";
import ResultCard from "@/components/tools/result/ResultCard";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import {
  calculateCapitalGains,
  CAPITAL_GAINS_RATES,
  type CapitalAssetType,
} from "@/lib/tools/capitalGains";
import { withinLimits } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";
import type { TaxConfigMeta } from "@/types/tools";

const MONTH_LIMITS = { min: 0, max: 600 };
const SLAB_LIMITS = { min: 0, max: 39 };

const inr = (n: number) => formatINR(n, { decimals: 0 });

export default function CapitalGainsCalculator({
  meta,
}: {
  meta: TaxConfigMeta;
}) {
  const [assetType, setAssetType] = useState<CapitalAssetType>("equity");
  const [purchase, setPurchase] = useState<number | null>(500000);
  const [sale, setSale] = useState<number | null>(800000);
  const [expenses, setExpenses] = useState<number | null>(0);
  const [months, setMonths] = useState(18);
  const [slab, setSlab] = useState(30);

  const result = useMemo(
    () =>
      calculateCapitalGains({
        assetType,
        purchasePrice: purchase ?? 0,
        salePrice: sale ?? 0,
        expenses: expenses ?? 0,
        holdingMonths: months,
        slabRatePercent: slab,
      }),
    [assetType, purchase, sale, expenses, months, slab],
  );
  const longAfter =
    assetType === "equity"
      ? CAPITAL_GAINS_RATES.equity.longTermMonths
      : CAPITAL_GAINS_RATES.other.longTermMonths;
  const valid = withinLimits(months, MONTH_LIMITS) && (assetType === "equity" || withinLimits(slab, SLAB_LIMITS));
  const hasPrices = (purchase ?? 0) > 0 && (sale ?? 0) > 0;
  const isLoss = result.gain < 0;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:gap-8">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <div className="flex flex-col gap-5">
          <RadioCards
            label="What Did You Sell?"
            value={assetType}
            onChange={setAssetType}
            options={[
              {
                value: "equity",
                label: "Shares / Equity Funds",
                sublabel: "Listed shares and equity mutual funds",
              },
              {
                value: "other",
                label: "Property, Gold & Others",
                sublabel: "Land, house, gold, unlisted shares",
              },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField
              label="Purchase Price"
              value={purchase}
              onChange={setPurchase}
            />
            <MoneyField label="Sale Price" value={sale} onChange={setSale} />
          </div>
          <MoneyField
            label="Expenses (brokerage, stamp duty, improvements)"
            value={expenses}
            onChange={setExpenses}
          />
          <NumberField
            label="Holding Period"
            value={months}
            onChange={setMonths}
            {...MONTH_LIMITS}
            suffix="months"
            hint={`Counted as long-term after ${longAfter} months.`}
          />
          {assetType === "other" ? (
            <NumberField
              label="Your Slab Rate (for short-term gain)"
              value={slab}
              onChange={setSlab}
              {...SLAB_LIMITS}
              suffix="%"
              hint="Starts at 30%, the highest slab. Change it to your own slab. Used only when the gain is short-term."
            />
          ) : null}
        </div>
      </div>

      <div className="lg:sticky lg:top-24">
        <ResultCard
          title="Capital Gains Tax"
          isEmpty={!valid || !hasPrices}
          emptyMessage={valid ? "Enter the purchase price and the sale price to see the tax." : "Correct the highlighted fields to see the result."}
          primaryValue={inr(result.totalTax)}
          animateNumber={result.totalTax}
          formatAnimated={inr}
          primarySubtext={
            isLoss
              ? "You have a capital loss, so no tax is due"
              : `${result.term === "long" ? "Long-term" : "Short-term"} gain at ${result.ratePercent}% plus 4% cess`
          }
          badges={[
            {
              label: result.term === "long" ? "Long-term" : "Short-term",
              tone: result.term === "long" ? "success" : "amber",
            },
          ]}
          rows={[
            {
              label: isLoss ? "Capital Loss" : "Capital Gain",
              value: inr(Math.abs(result.gain)),
              tone: isLoss ? "danger" : "default",
            },
            ...(result.exemption > 0
              ? [
                  {
                    label: "Exemption (annual limit)",
                    value: `− ${inr(result.exemption)}`,
                    tone: "success" as const,
                  },
                ]
              : []),
            { label: "Taxable Gain", value: inr(result.taxableGain) },
            { label: `Tax @ ${result.ratePercent}%`, value: inr(result.tax) },
            { label: "Health & Education Cess (4%)", value: inr(result.cess) },
            {
              label: "Total Tax",
              value: inr(result.totalTax),
              emphasize: true,
              tone: "brand",
            },
            {
              label: "Money in Hand After Tax",
              value: inr(result.netProceeds),
              emphasize: true,
            },
          ]}
          copyText={`Capital gain ${inr(result.gain)} (${result.term}-term). Total tax ${inr(result.totalTax)}.`}
          whatsappText={`Capital gains estimate: gain ${inr(result.gain)}, tax ${inr(result.totalTax)} (${result.term}-term).`}
          footer={
            <div className="flex flex-col gap-3">
              <p className="text-xs leading-5 text-muted">
                {result.rule}. Not included: surcharge, set-off of losses, and
                exemptions like 54/54F.
                {assetType === "other"
                  ? " For land or a house bought before 23 July 2024, a resident individual or HUF can also choose 20% with indexation if that is lower. Debt mutual funds bought from 1 April 2023 are always taxed at your slab rate."
                  : null}
              </p>
              <TaxConfigNote meta={meta} />
            </div>
          }
        />
      </div>
    </div>
  );
}
