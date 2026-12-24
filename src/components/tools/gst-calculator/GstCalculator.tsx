"use client";

import { useMemo, useState } from "react";
import MoneyField from "@/components/tools/fields/MoneyField";
import NumberField from "@/components/tools/fields/NumberField";
import RadioCards from "@/components/tools/fields/RadioCards";
import ResultCard from "@/components/tools/result/ResultCard";
import type { BreakdownRow } from "@/components/tools/result/BreakdownList";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import { calculateGst, calculateGstLines, type GstMode, type SupplyType } from "@/lib/tools/gst";
import { withinLimits } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";
import type { GstRateOption, TaxConfig } from "@/types/tools";

const RATE_LIMITS = { min: 0, max: 100 };
/** Cess on some goods went far above 100% on older invoices */
const CESS_LIMITS = { min: 0, max: 300 };

interface LineDraft {
  id: string;
  label: string;
  amount: number | null;
  rate: number;
  cess: number;
}

export default function GstCalculator({ taxConfig }: { taxConfig: TaxConfig }) {
  const [multiLine, setMultiLine] = useState(false);
  const [mode, setMode] = useState<GstMode>("add");
  const [supplyType, setSupplyType] = useState<SupplyType>("intra");

  // Single-line state
  const [amount, setAmount] = useState<number | null>(10000);
  const [rate, setRate] = useState<number>(18);
  const [isCustomRate, setIsCustomRate] = useState(false);
  const [cess, setCess] = useState<number>(0);

  // Multi-line state
  const [lines, setLines] = useState<LineDraft[]>([
    { id: "l1", label: "Item 1", amount: 10000, rate: 18, cess: 0 },
    { id: "l2", label: "Item 2", amount: 5000, rate: 5, cess: 0 },
  ]);

  const ratesValid = multiLine
    ? lines.every((l) => withinLimits(l.rate, RATE_LIMITS) && withinLimits(l.cess, CESS_LIMITS))
    : withinLimits(rate, RATE_LIMITS) && withinLimits(cess, CESS_LIMITS);

  const result = useMemo(() => {
    if (!ratesValid) return null;
    if (!multiLine) {
      if (amount === null || amount <= 0) return null;
      return calculateGst({ amountRupees: amount, ratePercent: rate, mode, supplyType, cessPercent: cess });
    }
    const validLines = lines.filter((l) => l.amount !== null && l.amount > 0);
    if (!validLines.length) return null;
    return calculateGstLines(
      validLines.map((l) => ({
        amountRupees: l.amount!,
        ratePercent: l.rate,
        mode,
        supplyType,
        cessPercent: l.cess,
      })),
    );
  }, [ratesValid, multiLine, amount, rate, mode, supplyType, cess, lines]);

  const breakdown: BreakdownRow[] = useMemo(() => {
    if (!result) return [];
    const rows: BreakdownRow[] = [
      { label: "Taxable Value (Excl. GST)", value: formatINR(result.taxableValue) },
    ];
    if (supplyType === "intra") {
      rows.push({
        label: "CGST",
        value: formatINR(result.cgst),
        hint: result.splitRounded ? "Split rounded (+₹0.01 to CGST)" : undefined,
      });
      rows.push({ label: "SGST / UTGST", value: formatINR(result.sgst) });
    } else {
      rows.push({ label: "IGST", value: formatINR(result.igst) });
    }
    rows.push({ label: "Total GST", value: formatINR(result.gstTotal), tone: "brand" });
    if (result.cess > 0) {
      rows.push({ label: "Compensation Cess", value: formatINR(result.cess) });
    }
    rows.push({ label: "Gross Total (Incl. GST)", value: formatINR(result.totalAmount), emphasize: true });
    return rows;
  }, [result, supplyType]);

  const summaryText = result
    ? `GST Calculation (${mode === "add" ? "Add GST" : "Remove GST"}, ${
        supplyType === "intra" ? "CGST+SGST" : "IGST"
      })\nTaxable: ${formatINR(result.taxableValue)}\nGST: ${formatINR(result.gstTotal)}${
        supplyType === "intra" ? ` (CGST ${formatINR(result.cgst)} + SGST ${formatINR(result.sgst)})` : ` (IGST ${formatINR(result.igst)})`
      }${result.cess > 0 ? `\nCess: ${formatINR(result.cess)}` : ""}\nTotal: ${formatINR(result.totalAmount)}`
    : "";

  const oldRates = taxConfig.gstRates.filter((g) => g.historical);
  const rateButton = (g: GstRateOption) => {
    const selected = !isCustomRate && rate === g.rate;
    return (
      <button
        key={g.rate}
        type="button"
        aria-pressed={selected}
        onClick={() => {
          setIsCustomRate(false);
          setRate(g.rate);
        }}
        className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition ${
          selected ? "border-brand bg-brand text-white" : "border-[#e6e6e6] bg-white text-ink-black hover:border-brand/60"
        }`}
      >
        {g.rate}%
      </button>
    );
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      { id: `l-${Date.now()}`, label: `Item ${prev.length + 1}`, amount: 1000, rate: 18, cess: 0 },
    ]);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-8">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold tracking-wide text-muted uppercase">Inputs</span>
            <button
              type="button"
              onClick={() => setMultiLine((v) => !v)}
              className="rounded-full border border-[#e6e6e6] bg-canvas/70 px-4 py-1.5 text-sm font-medium text-ink-black transition hover:border-brand hover:text-brand"
            >
              {multiLine ? "Switch to Single Amount" : "Switch to Multi-Line Items"}
            </button>
          </div>

          <RadioCards
            label="Calculation mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "add", label: "Add GST", sublabel: "Amount is before tax" },
              { value: "remove", label: "Remove GST", sublabel: "Amount includes GST" },
            ]}
          />

          <RadioCards
            label="Place of supply"
            value={supplyType}
            onChange={setSupplyType}
            options={[
              { value: "intra", label: "Within state (CGST + SGST)", sublabel: "Same state / UT" },
              { value: "inter", label: "Other state (IGST)", sublabel: "Inter-state supply" },
            ]}
          />

          {!multiLine ? (
            <>
              <MoneyField
                label={mode === "add" ? "Taxable Amount (before GST)" : "Total Amount (including GST)"}
                value={amount}
                onChange={setAmount}
                max={999_999_999_999_999}
              />

              <div className="flex flex-col gap-2">
                <span className="text-[16px] leading-6 font-medium text-ink-black">GST Rate (%)</span>
                <div className="flex flex-wrap gap-2">
                  {taxConfig.gstRates.filter((g) => !g.historical).map(rateButton)}
                  <button
                    type="button"
                    onClick={() => setIsCustomRate(true)}
                    className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition ${
                      isCustomRate
                        ? "border-brand bg-brand text-white"
                        : "border-[#e6e6e6] bg-white text-ink-black hover:border-brand/60"
                    }`}
                  >
                    Custom
                  </button>
                </div>
                {oldRates.length ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted">Old rates, for invoices before 22 Sep 2025:</span>
                    {oldRates.map(rateButton)}
                  </div>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {isCustomRate ? (
                  <NumberField label="Custom GST Rate" value={rate} onChange={setRate} {...RATE_LIMITS} step={0.25} suffix="%" />
                ) : null}
                <NumberField
                  label="Optional Cess %"
                  value={cess}
                  onChange={setCess}
                  {...CESS_LIMITS}
                  step={0.5}
                  suffix="%"
                  hint={taxConfig.gstCessNotes}
                />
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-4">
              {lines.map((line, idx) => (
                <div key={line.id} className="rounded-2xl border border-[#eceef2] bg-[#f8f9fc] p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink-black">Item #{idx + 1}</span>
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
                        className="text-xs font-medium text-[#f83434] hover:underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <MoneyField
                      label="Amount"
                      value={line.amount}
                      onChange={(val) => setLines((prev) => prev.map((l) => (l.id === line.id ? { ...l, amount: val } : l)))}
                    />
                    <NumberField
                      label="GST %"
                      value={line.rate}
                      onChange={(val) => setLines((prev) => prev.map((l) => (l.id === line.id ? { ...l, rate: val } : l)))}
                      {...RATE_LIMITS}
                      step={0.25}
                      suffix="%"
                    />
                    <NumberField
                      label="Cess %"
                      value={line.cess}
                      onChange={(val) => setLines((prev) => prev.map((l) => (l.id === line.id ? { ...l, cess: val } : l)))}
                      {...CESS_LIMITS}
                      step={0.5}
                      suffix="%"
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addLine}
                className="min-h-[46px] self-start rounded-full border border-brand px-5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white"
              >
                + Add another item
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="lg:sticky lg:top-24">
        <ResultCard
          title={mode === "add" ? "Total Amount (Incl. GST)" : "Taxable Base (Excl. GST)"}
          primaryValue={result ? formatINR(mode === "add" ? result.totalAmount : result.taxableValue) : "₹0.00"}
          animateNumber={result ? (mode === "add" ? result.totalAmount : result.taxableValue) : null}
          formatAnimated={(n) => formatINR(n)}
          primarySubtext={
            result
              ? `GST: ${formatINR(result.gstTotal)} (${supplyType === "intra" ? "CGST + SGST" : "IGST"})`
              : undefined
          }
          badges={[
            { label: mode === "add" ? "Forward GST" : "Reverse GST", tone: "brand" },
            ...(result?.splitRounded ? [{ label: "Split rounded", tone: "amber" as const }] : []),
          ]}
          rows={breakdown}
          copyText={summaryText}
          whatsappText={summaryText}
          isEmpty={!result}
          emptyMessage={ratesValid ? "Enter a positive amount to calculate GST." : "Correct the highlighted rate to see the result."}
          footer={<TaxConfigNote meta={taxConfig.meta} />}
        />
      </div>
    </div>
  );
}
