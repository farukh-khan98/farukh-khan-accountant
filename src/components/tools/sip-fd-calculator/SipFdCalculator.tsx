"use client";

import { useMemo, useState } from "react";
import MoneyField from "@/components/tools/fields/MoneyField";
import NumberField from "@/components/tools/fields/NumberField";
import SelectField from "@/components/tools/fields/SelectField";
import TabBar from "@/components/tools/fields/TabBar";
import ResultCard from "@/components/tools/result/ResultCard";
import { calculateFd, calculateSip } from "@/lib/tools/finance";
import { withinLimits } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";

type Mode = "sip" | "fd";
const SIP_RETURN = { min: 0, max: 50 };
const SIP_YEARS = { min: 1, max: 50, integer: true };
const STEP_UP = { min: 0, max: 50 };
const FD_RATE = { min: 0, max: 25 };
const FD_MONTHS = { min: 1, max: 240 };
const FIX_FIELDS = "Correct the highlighted fields to see the result.";
const COMPOUNDING = [
  { value: "4", label: "Quarterly (most banks)" },
  { value: "12", label: "Monthly" },
  { value: "2", label: "Half-yearly" },
  { value: "1", label: "Yearly" },
  { value: "0", label: "Simple interest (no compounding)" },
];

export default function SipFdCalculator() {
  const [mode, setMode] = useState<Mode>("sip");

  const [monthly, setMonthly] = useState<number | null>(10000);
  const [sipReturn, setSipReturn] = useState(12);
  const [sipYears, setSipYears] = useState(10);
  const [stepUp, setStepUp] = useState(0);

  const [principal, setPrincipal] = useState<number | null>(500000);
  const [fdRate, setFdRate] = useState(7);
  const [fdMonths, setFdMonths] = useState(36);
  const [compounding, setCompounding] = useState("4");

  const sipValid = withinLimits(sipReturn, SIP_RETURN) && withinLimits(sipYears, SIP_YEARS) && withinLimits(stepUp, STEP_UP);
  const fdValid = withinLimits(fdRate, FD_RATE) && withinLimits(fdMonths, FD_MONTHS);

  const sip = useMemo(
    () =>
      monthly && monthly > 0 && sipValid
        ? calculateSip(monthly, sipReturn, sipYears, stepUp)
        : null,
    [monthly, sipReturn, sipYears, stepUp, sipValid],
  );
  const fd = useMemo(
    () =>
      principal && principal > 0 && fdValid
        ? calculateFd(
            principal,
            fdRate,
            fdMonths,
            Number(compounding) as 0 | 1 | 2 | 4 | 12,
          )
        : null,
    [principal, fdRate, fdMonths, compounding, fdValid],
  );

  return (
    <div className="flex flex-col gap-6">
      <TabBar
        label="Investment type"
        value={mode}
        onChange={setMode}
        tabs={[
          { value: "sip", label: "SIP Calculator" },
          { value: "fd", label: "FD Calculator" },
        ]}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:gap-8">
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          {mode === "sip" ? (
            <div className="flex flex-col gap-5">
              <MoneyField
                label="Monthly Investment"
                value={monthly}
                onChange={setMonthly}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Expected Return (per year)"
                  value={sipReturn}
                  onChange={setSipReturn}
                  {...SIP_RETURN}
                  step={0.5}
                  suffix="%"
                />
                <NumberField
                  label="Time Period"
                  value={sipYears}
                  onChange={setSipYears}
                  {...SIP_YEARS}
                  suffix="years"
                />
              </div>
              <NumberField
                label="Yearly Step-up (optional)"
                value={stepUp}
                onChange={setStepUp}
                {...STEP_UP}
                suffix="%"
                hint="Raise your SIP by this percent every year."
              />
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <MoneyField
                label="Deposit Amount"
                value={principal}
                onChange={setPrincipal}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Interest Rate (per year)"
                  value={fdRate}
                  onChange={setFdRate}
                  {...FD_RATE}
                  step={0.05}
                  suffix="%"
                />
                <NumberField
                  label="Tenure"
                  value={fdMonths}
                  onChange={setFdMonths}
                  {...FD_MONTHS}
                  suffix="months"
                />
              </div>
              <SelectField
                label="Interest Compounding"
                value={compounding}
                onChange={setCompounding}
                options={COMPOUNDING}
              />
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24">
          {mode === "sip" ? (
            <ResultCard
              title="Expected Value After SIP"
              primaryValue={
                sip ? formatINR(sip.maturity, { decimals: 0 }) : "₹0"
              }
              animateNumber={sip?.maturity ?? 0}
              formatAnimated={(n) => formatINR(n, { decimals: 0 })}
              isEmpty={!sip}
              emptyMessage={sipValid ? undefined : FIX_FIELDS}
              rows={
                sip
                  ? [
                      {
                        label: "Total Invested",
                        value: formatINR(sip.invested, { decimals: 0 }),
                      },
                      {
                        label: "Estimated Returns",
                        value: formatINR(sip.gain, { decimals: 0 }),
                        tone: "success",
                      },
                      {
                        label: "Maturity Value",
                        value: formatINR(sip.maturity, { decimals: 0 }),
                        emphasize: true,
                        tone: "brand",
                      },
                    ]
                  : []
              }
              copyText={
                sip
                  ? `SIP of ${formatINR(monthly ?? 0, { decimals: 0 })} a month for ${sipYears} years at ${sipReturn}%: ${formatINR(sip.maturity, { decimals: 0 })}`
                  : ""
              }
              whatsappText={
                sip
                  ? `SIP estimate: invest ${formatINR(sip.invested, { decimals: 0 })}, expected value ${formatINR(sip.maturity, { decimals: 0 })} (assuming ${sipReturn}% a year, not guaranteed).`
                  : ""
              }
              footer={
                <p className="mt-4 text-xs leading-5 text-muted">
                  Mutual fund returns are market-linked and not guaranteed. This
                  is an illustration, not advice.
                </p>
              }
            />
          ) : (
            <ResultCard
              title="Maturity Amount"
              primaryValue={fd ? formatINR(fd.maturity) : "₹0.00"}
              animateNumber={fd?.maturity ?? 0}
              formatAnimated={(n) => formatINR(n)}
              isEmpty={!fd}
              emptyMessage={fdValid ? undefined : FIX_FIELDS}
              rows={
                fd
                  ? [
                      {
                        label: "Deposit Amount",
                        value: formatINR(principal ?? 0),
                      },
                      {
                        label: "Interest Earned",
                        value: formatINR(fd.interest),
                        tone: "success",
                      },
                      {
                        label: "Maturity Value",
                        value: formatINR(fd.maturity),
                        emphasize: true,
                        tone: "brand",
                      },
                      {
                        label: "Effective Yearly Yield",
                        value: `${fd.effectiveYieldPercent}%`,
                      },
                    ]
                  : []
              }
              copyText={
                fd
                  ? `FD of ${formatINR(principal ?? 0)} for ${fdMonths} months at ${fdRate}%: maturity ${formatINR(fd.maturity)}`
                  : ""
              }
              whatsappText={
                fd
                  ? `FD estimate: ${formatINR(principal ?? 0)} grows to ${formatINR(fd.maturity)} in ${fdMonths} months at ${fdRate}%.`
                  : ""
              }
              footer={
                <p className="mt-4 text-xs leading-5 text-muted">
                  Interest on FDs is taxable at your slab rate, and banks deduct
                  TDS above their limits.
                </p>
              }
            />
          )}
        </div>
      </div>

      {mode === "sip" && sip ? (
        <div className="print-area rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.1)] sm:p-7">
          <h2 className="text-h4 text-ink">Year-by-Year Growth</h2>
          <div
            tabIndex={0}
            className="mt-4 overflow-x-auto rounded-2xl border border-[#eceef2]"
          >
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-[#f8f9fc] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3 text-right">Monthly SIP</th>
                  <th className="px-4 py-3 text-right">Total Invested</th>
                  <th className="px-4 py-3 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceef2]">
                {sip.rows.map((r) => (
                  <tr key={r.year}>
                    <td className="px-4 py-2.5 font-medium">Year {r.year}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatINR(r.monthlyInvestment, { decimals: 0 })}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatINR(r.invested, { decimals: 0 })}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-brand tabular-nums">
                      {formatINR(r.value, { decimals: 0 })}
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
