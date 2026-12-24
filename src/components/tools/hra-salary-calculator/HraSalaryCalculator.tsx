"use client";

import { useMemo, useState } from "react";
import MoneyField from "@/components/tools/fields/MoneyField";
import NumberField from "@/components/tools/fields/NumberField";
import RadioCards from "@/components/tools/fields/RadioCards";
import TabBar from "@/components/tools/fields/TabBar";
import ResultCard from "@/components/tools/result/ResultCard";
import { withinLimits } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";
import { calculateCtc, calculateHra } from "@/lib/tools/salary";

type Mode = "hra" | "ctc";
const BASIC_LIMITS = { min: 10, max: 100 };
const HRA_LIMITS = { min: 0, max: 100 };
const inr = (n: number) => formatINR(n, { decimals: 0 });

export default function HraSalaryCalculator() {
  const [mode, setMode] = useState<Mode>("hra");

  const [basic, setBasic] = useState<number | null>(50000);
  const [hraRecv, setHraRecv] = useState<number | null>(20000);
  const [rent, setRent] = useState<number | null>(18000);
  const [metro, setMetro] = useState<"metro" | "non">("metro");

  const [ctc, setCtc] = useState<number | null>(1200000);
  const [basicPct, setBasicPct] = useState(40);
  const [hraPct, setHraPct] = useState(50);
  const [pf, setPf] = useState<"ceiling" | "full">("ceiling");
  const [pt, setPt] = useState<number | null>(0);

  const hra = useMemo(
    () =>
      calculateHra({
        basicDaMonthly: basic ?? 0,
        hraReceivedMonthly: hraRecv ?? 0,
        rentPaidMonthly: rent ?? 0,
        metro: metro === "metro",
      }),
    [basic, hraRecv, rent, metro],
  );
  const salary = useMemo(
    () =>
      calculateCtc({
        annualCtc: ctc ?? 0,
        basicPercentOfCtc: basicPct,
        hraPercentOfBasic: hraPct,
        pfOnCeiling: pf === "ceiling",
        professionalTaxYearly: pt ?? 0,
      }),
    [ctc, basicPct, hraPct, pf, pt],
  );

  const ctcValid = withinLimits(basicPct, BASIC_LIMITS) && withinLimits(hraPct, HRA_LIMITS);

  return (
    <div className="flex flex-col gap-6">
      <TabBar
        label="Salary tools"
        value={mode}
        onChange={setMode}
        tabs={[
          { value: "hra", label: "HRA Exemption" },
          { value: "ctc", label: "CTC to In-hand Salary" },
        ]}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:gap-8">
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          {mode === "hra" ? (
            <div className="flex flex-col gap-5">
              <MoneyField
                label="Basic Salary + DA (per month)"
                value={basic}
                onChange={setBasic}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyField
                  label="HRA Received (per month)"
                  value={hraRecv}
                  onChange={setHraRecv}
                />
                <MoneyField
                  label="Rent Paid (per month)"
                  value={rent}
                  onChange={setRent}
                />
              </div>
              <RadioCards
                label="City You Live In"
                value={metro}
                onChange={setMetro}
                options={[
                  {
                    value: "metro",
                    label: "Metro",
                    sublabel: "Delhi, Mumbai, Kolkata, Chennai (50%)",
                  },
                  {
                    value: "non",
                    label: "Non-metro",
                    sublabel: "All other cities (40%)",
                  },
                ]}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <MoneyField label="Annual CTC" value={ctc} onChange={setCtc} />
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Basic as % of CTC"
                  value={basicPct}
                  onChange={setBasicPct}
                  {...BASIC_LIMITS}
                  suffix="%"
                />
                <NumberField
                  label="HRA as % of Basic"
                  value={hraPct}
                  onChange={setHraPct}
                  {...HRA_LIMITS}
                  suffix="%"
                />
              </div>
              <RadioCards
                label="PF Calculated On"
                value={pf}
                onChange={setPf}
                options={[
                  {
                    value: "ceiling",
                    label: "Wage ceiling",
                    sublabel: "12% of up to ₹15,000 a month",
                  },
                  {
                    value: "full",
                    label: "Full basic",
                    sublabel: "12% of the whole basic",
                  },
                ]}
              />
              <MoneyField
                label="Professional Tax (per year)"
                value={pt}
                onChange={setPt}
                hint="Depends on your state; enter 0 if it does not apply."
              />
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24">
          {mode === "hra" ? (
            <ResultCard
              title="HRA Exempt From Tax (per year)"
              primaryValue={inr(hra.exempt)}
              animateNumber={hra.exempt}
              formatAnimated={inr}
              primarySubtext={`Taxable HRA: ${inr(hra.taxable)} a year`}
              rows={[
                { label: "1. Actual HRA received", value: inr(hra.actualHra) },
                {
                  label: "2. Rent paid less 10% of salary",
                  value: inr(hra.rentMinusTenPercent),
                },
                {
                  label: `3. ${hra.percentUsed}% of salary`,
                  value: inr(hra.percentOfSalary),
                },
                {
                  label: "Exempt (least of the three)",
                  value: inr(hra.exempt),
                  emphasize: true,
                  tone: "success",
                },
                {
                  label: "Taxable HRA",
                  value: inr(hra.taxable),
                  tone: "warning",
                },
              ]}
              copyText={`HRA exemption: ${inr(hra.exempt)} a year | Taxable HRA: ${inr(hra.taxable)}`}
              whatsappText={`HRA estimate: ${inr(hra.exempt)} exempt and ${inr(hra.taxable)} taxable per year.`}
              footer={
                <p className="mt-4 text-xs leading-5 text-muted">
                  HRA exemption is available only under the old tax regime, and
                  you need rent receipts (and the landlord&apos;s PAN if rent is
                  above ₹1,00,000 a year).
                </p>
              }
            />
          ) : (
            <ResultCard
              title="Monthly In-hand Salary (before income tax)"
              isEmpty={!ctcValid}
              emptyMessage="Correct the highlighted fields to see the result."
              primaryValue={inr(salary.inHandMonthly)}
              animateNumber={salary.inHandMonthly}
              formatAnimated={inr}
              primarySubtext={`${inr(salary.inHandYearly)} a year before TDS`}
              rows={[
                { label: "Basic", value: inr(salary.basic) },
                { label: "HRA", value: inr(salary.hra) },
                {
                  label: "Special allowance",
                  value: inr(salary.specialAllowance),
                },
                {
                  label: "Gross salary",
                  value: inr(salary.grossSalary),
                  emphasize: true,
                },
                {
                  label: "Employer PF (inside CTC)",
                  value: inr(salary.employerPf),
                },
                {
                  label: "Employee PF",
                  value: `− ${inr(salary.employeePf)}`,
                  tone: "warning",
                },
                {
                  label: "Professional tax",
                  value: `− ${inr(salary.professionalTax)}`,
                  tone: "warning",
                },
                {
                  label: "In-hand per year",
                  value: inr(salary.inHandYearly),
                  emphasize: true,
                  tone: "brand",
                },
              ]}
              copyText={`CTC ${inr(ctc ?? 0)} → in-hand about ${inr(salary.inHandMonthly)} a month before income tax`}
              whatsappText={`Salary estimate: CTC ${inr(ctc ?? 0)} gives about ${inr(salary.inHandMonthly)} a month in hand, before income tax.`}
              footer={
                <p className="mt-4 text-xs leading-5 text-muted">
                  Income tax (TDS) is not deducted here. Use the Income Tax
                  Calculator to see what your employer will deduct. Gratuity and
                  bonuses vary by company.
                </p>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
