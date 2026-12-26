"use client";

import { useMemo, useState } from "react";
import { DownloadIcon } from "@/components/common/Icons";
import MoneyField from "@/components/tools/fields/MoneyField";
import NumberField from "@/components/tools/fields/NumberField";
import TabBar from "@/components/tools/fields/TabBar";
import ResultCard from "@/components/tools/result/ResultCard";
import { calculateEmi } from "@/lib/tools/finance";
import { withinLimits } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";
import { downloadXlsx } from "@/lib/tools/spreadsheetIo";

type Unit = "years" | "months";

const RATE_LIMITS = { min: 0, max: 40 };
const TENURE_LIMITS = { years: { min: 1, max: 50 }, months: { min: 1, max: 600, integer: true } };

export default function EmiCalculator() {
  const [amount, setAmount] = useState<number | null>(2500000);
  const [rate, setRate] = useState(8.75);
  const [tenure, setTenure] = useState(20);
  const [unit, setUnit] = useState<Unit>("years");

  const months = unit === "years" ? Math.round(tenure * 12) : tenure;
  const valid = withinLimits(rate, RATE_LIMITS) && withinLimits(tenure, TENURE_LIMITS[unit]);
  const result = useMemo(
    () =>
      amount && amount > 0 && valid
        ? calculateEmi(amount, rate, months)
        : null,
    [amount, rate, months, valid],
  );

  const yearly = useMemo(() => {
    if (!result) return [];
    const map = new Map<
      number,
      { year: number; principal: number; interest: number; balance: number }
    >();
    for (const r of result.rows) {
      const y = Math.ceil(r.month / 12);
      const cur = map.get(y) ?? {
        year: y,
        principal: 0,
        interest: 0,
        balance: 0,
      };
      cur.principal += r.principal;
      cur.interest += r.interest;
      cur.balance = r.balance;
      map.set(y, cur);
    }
    return [...map.values()];
  }, [result]);

  const interestShare =
    result && result.totalPayment > 0
      ? Math.round((result.totalInterest / result.totalPayment) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:gap-8">
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          <div className="flex flex-col gap-5">
            <MoneyField
              label="Loan Amount"
              value={amount}
              onChange={setAmount}
            />
            <NumberField
              label="Interest Rate (per year)"
              value={rate}
              onChange={setRate}
              {...RATE_LIMITS}
              step={0.05}
              suffix="%"
            />
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <NumberField
                label="Loan Tenure"
                value={tenure}
                onChange={setTenure}
                {...TENURE_LIMITS[unit]}
              />
              <TabBar
                label="Tenure unit"
                value={unit}
                onChange={(u) => {
                  setTenure((t) =>
                    u === "months"
                      ? Math.min(600, t * 12)
                      : Math.max(1, Math.round(t / 12)),
                  );
                  setUnit(u);
                }}
                tabs={[
                  { value: "years", label: "Years" },
                  { value: "months", label: "Months" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <ResultCard
            title="Monthly EMI"
            primaryValue={result ? formatINR(result.emi) : "₹0.00"}
            animateNumber={result?.emi ?? 0}
            formatAnimated={(n) => formatINR(n)}
            primarySubtext={
              result ? `For ${months} months at ${rate}% a year` : undefined
            }
            isEmpty={!result}
            emptyMessage={valid ? undefined : "Correct the highlighted fields to see the result."}
            rows={
              result
                ? [
                    {
                      label: "Principal Amount",
                      value: formatINR(amount ?? 0),
                    },
                    {
                      label: "Total Interest",
                      value: formatINR(result.totalInterest),
                      tone: "warning",
                    },
                    {
                      label: "Total Payment",
                      value: formatINR(result.totalPayment),
                      emphasize: true,
                      tone: "brand",
                    },
                    {
                      label: "Interest as share of total",
                      value: `${interestShare}%`,
                    },
                  ]
                : []
            }
            copyText={
              result
                ? `EMI: ${formatINR(result.emi)} | Total interest: ${formatINR(result.totalInterest)} | Total payment: ${formatINR(result.totalPayment)}`
                : ""
            }
            whatsappText={
              result
                ? `Loan EMI estimate: ${formatINR(result.emi)} a month for ${months} months at ${rate}%. Total interest ${formatINR(result.totalInterest)}.`
                : ""
            }
            footer={
              result ? (
                <button
                  type="button"
                  onClick={() =>
                    downloadXlsx(
                      [
                        {
                          name: "EMI schedule",
                          headers: [
                            "Month",
                            "EMI",
                            "Principal",
                            "Interest",
                            "Balance",
                          ],
                          rows: result.rows.map((r) => [
                            r.month,
                            r.emi,
                            r.principal,
                            r.interest,
                            r.balance,
                          ]),
                        },
                      ],
                      "emi-schedule.xlsx",
                    )
                  }
                  className="print-hide inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-medium text-white"
                >
                  <DownloadIcon />
                  <span>Download Schedule (.xlsx)</span>
                </button>
              ) : null
            }
          />
        </div>
      </div>

      {result ? (
        <div className="print-area rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.1)] sm:p-7">
          <h2 className="text-h4 text-ink">Year-by-Year Repayment Summary</h2>
          <div
            tabIndex={0}
            className="mt-4 overflow-x-auto rounded-2xl border border-[#eceef2]"
          >
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-[#f8f9fc] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3 text-right">Principal Paid</th>
                  <th className="px-4 py-3 text-right">Interest Paid</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceef2]">
                {yearly.map((y) => (
                  <tr key={y.year}>
                    <td className="px-4 py-2.5 font-medium">Year {y.year}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatINR(y.principal)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatINR(y.interest)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(y.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
