"use client";

import { useMemo, useState } from "react";
import DateField from "@/components/tools/fields/DateField";
import MoneyField from "@/components/tools/fields/MoneyField";
import RadioCards from "@/components/tools/fields/RadioCards";
import SelectField from "@/components/tools/fields/SelectField";
import ResultCard from "@/components/tools/result/ResultCard";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import {
  calculateGstInterest,
  calculateGstLateFee,
  calculateTdsInterestAndFee,
} from "@/lib/tools/interest";
import { formatINR } from "@/lib/tools/money";
import { dateError } from "@/lib/tools/limits";
import { gstExampleDates, tdsExampleDates } from "@/lib/tools/today";
import { useToday } from "@/components/tools/fields/useToday";
import type { TaxConfig } from "@/types/tools";

type InterestTab = "gst-fee" | "gst-interest" | "tds";

export default function InterestCalculator({ taxConfig }: { taxConfig: TaxConfig }) {
  const rules = taxConfig.interestFeeRules;
  const [tab, setTab] = useState<InterestTab>("gst-fee");

  // Dates the visitor has edited; the rest are examples worked out from today's date
  const [dates, setDates] = useState<Record<string, string>>({});
  const setDate = (key: string) => (value: string) => setDates((o) => ({ ...o, [key]: value }));
  const today = useToday();
  const gstDates = useMemo(() => gstExampleDates(today), [today]);
  const tdsDates = useMemo(() => tdsExampleDates(today), [today]);

  // GST Late Fee
  const [returnType, setReturnType] = useState<"GSTR-1" | "GSTR-3B">("GSTR-3B");
  const feeDueDate = dates.feeDueDate ?? gstDates.due;
  const feeFilingDate = dates.feeFilingDate ?? gstDates.actual;
  const [isNil, setIsNil] = useState<"non-nil" | "nil">("non-nil");
  const [turnoverBand, setTurnoverBand] = useState(rules.gstLateFee[0]?.turnoverBands[0]?.id ?? "upto1.5cr");

  // GST Interest
  const [gstPrincipal, setGstPrincipal] = useState<number | null>(100000);
  const intDueDate = dates.intDueDate ?? gstDates.due;
  const intPaidDate = dates.intPaidDate ?? gstDates.actual;
  const [intKind, setIntKind] = useState<"latePayment" | "wrongItc">("latePayment");

  // TDS Interest & Fee
  const [tdsAmount, setTdsAmount] = useState<number | null>(15000);
  const tdsDedDue = dates.tdsDedDue ?? tdsDates.deduction;
  const tdsDedActual = dates.tdsDedActual ?? tdsDates.deduction;
  const tdsDepDue = dates.tdsDepDue ?? tdsDates.depositDue;
  const tdsDepActual = dates.tdsDepActual ?? tdsDates.depositActual;
  const tdsRetDue = dates.tdsRetDue ?? tdsDates.returnDue;
  const tdsRetActual = dates.tdsRetActual ?? tdsDates.returnActual;

  const activeFeeRule = rules.gstLateFee.find((r) => r.returnType === returnType) ?? rules.gstLateFee[0];

  const gstFeeRes = useMemo(
    () =>
      calculateGstLateFee(rules, {
        returnType,
        dueDate: feeDueDate,
        filingDate: feeFilingDate,
        isNil: isNil === "nil",
        turnoverBandId: turnoverBand,
      }),
    [rules, returnType, feeDueDate, feeFilingDate, isNil, turnoverBand],
  );

  const gstIntRes = useMemo(
    () =>
      calculateGstInterest(rules, {
        principal: gstPrincipal ?? 0,
        dueDate: intDueDate,
        paidDate: intPaidDate,
        kind: intKind,
      }),
    [rules, gstPrincipal, intDueDate, intPaidDate, intKind],
  );

  // Each part (deduction, deposit, return) can be skipped by leaving both of its dates empty.
  const pairErrors = (due: string, actual: string) =>
    !due && !actual ? [undefined, undefined] : [dateError(due), dateError(actual)];
  const [dedDueError, dedActualError] = pairErrors(tdsDedDue, tdsDedActual);
  const [depDueError, depActualError] = pairErrors(tdsDepDue, tdsDepActual);
  const [retDueError, retActualError] = pairErrors(tdsRetDue, tdsRetActual);
  const tdsErrors = {
    tdsDedDue: dedDueError,
    tdsDedActual: dedActualError ?? (tdsDepActual && !tdsDedActual ? "Needed to work out deposit interest." : undefined),
    tdsDepDue: depDueError,
    tdsDepActual:
      depActualError ?? (tdsDepActual && tdsDedActual && tdsDepActual < tdsDedActual ? "Cannot be before the deduction date." : undefined),
    tdsRetDue: retDueError,
    tdsRetActual: retActualError,
  };

  const tdsRes = useMemo(
    () =>
      calculateTdsInterestAndFee(rules, {
        tdsAmount: tdsAmount ?? 0,
        deductionDueDate: tdsDedDue,
        actualDeductionDate: tdsDedActual,
        depositDueDate: tdsDepDue,
        actualDepositDate: tdsDepActual,
        returnDueDate: tdsRetDue,
        actualReturnFilingDate: tdsRetActual,
      }),
    [rules, tdsAmount, tdsDedDue, tdsDedActual, tdsDepDue, tdsDepActual, tdsRetDue, tdsRetActual],
  );

  const feeDatesOk = !dateError(feeDueDate) && !dateError(feeFilingDate);
  const intDatesOk = !dateError(intDueDate) && !dateError(intPaidDate);
  const tdsDatesOk = !Object.values(tdsErrors).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Interest and late-fee calculator tabs">
        {(
          [
            ["gst-fee", "GST Late Fee (GSTR-1 / 3B)"],
            ["gst-interest", "GST Interest"],
            ["tds", "TDS Interest & 234E Late Fee"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition ${
              tab === id ? "bg-brand text-white" : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-8">
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          {tab === "gst-fee" ? (
            <div className="flex flex-col gap-5">
              <RadioCards
                label="GST Return Type"
                value={returnType}
                onChange={setReturnType}
                options={[
                  { value: "GSTR-3B", label: "GSTR-3B" },
                  { value: "GSTR-1", label: "GSTR-1" },
                ]}
              />
              <RadioCards
                label="Return Status"
                value={isNil}
                onChange={setIsNil}
                options={[
                  { value: "non-nil", label: "Regular (Non-Nil)" },
                  { value: "nil", label: "Nil Return" },
                ]}
              />
              {isNil === "non-nil" && activeFeeRule ? (
                <SelectField
                  label="Turnover Band (Late-Fee Cap)"
                  value={turnoverBand}
                  onChange={setTurnoverBand}
                  options={activeFeeRule.turnoverBands.map((b) => ({
                    value: b.id,
                    label: `${b.label} (Cap ${formatINR(b.maxCap, { decimals: 0 })})`,
                  }))}
                />
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField label="Due Date (Editable if extended)" value={feeDueDate} onChange={setDate("feeDueDate")} error={dateError(feeDueDate)} />
                <DateField label="Actual / Expected Filing Date" value={feeFilingDate} onChange={setDate("feeFilingDate")} error={dateError(feeFilingDate)} />
              </div>
              <p className="text-xs text-muted">
                Convention: Filing on or before the due date incurs ₹0 late fee; the day after the due date counts as day 1.
              </p>
            </div>
          ) : null}

          {tab === "gst-interest" ? (
            <div className="flex flex-col gap-5">
              <RadioCards
                label="Interest Scenario"
                value={intKind}
                onChange={setIntKind}
                options={[
                  { value: "latePayment", label: "Late Tax Payment", sublabel: `${rules.gstInterest.latePaymentRatePa}% p.a.` },
                  { value: "wrongItc", label: "Wrong ITC Used", sublabel: `${rules.gstInterest.wrongItcRatePa}% p.a.` },
                ]}
              />
              <MoneyField label="Tax / ITC Principal Amount" value={gstPrincipal} onChange={setGstPrincipal} />
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField label={intKind === "wrongItc" ? "Date the ITC Was Used" : "Due Date"} value={intDueDate} onChange={setDate("intDueDate")} error={dateError(intDueDate)} />
                <DateField label="Payment / Reversal Date" value={intPaidDate} onChange={setDate("intPaidDate")} error={dateError(intPaidDate)} />
              </div>
              {intKind === "wrongItc" ? (
                <p className="text-xs text-muted">
                  Interest runs only on wrong ITC that you used to pay tax. ITC that was only claimed and stayed in your credit ledger has no interest.
                </p>
              ) : null}
            </div>
          ) : null}

          {tab === "tds" ? (
            <div className="flex flex-col gap-5">
              <MoneyField label="TDS Amount" value={tdsAmount} onChange={setTdsAmount} />
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField label="Deduction Due Date" value={tdsDedDue} onChange={setDate("tdsDedDue")} error={tdsErrors.tdsDedDue} />
                <DateField label="Actual Deduction Date" value={tdsDedActual} onChange={setDate("tdsDedActual")} error={tdsErrors.tdsDedActual} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField label="Deposit Due Date" value={tdsDepDue} onChange={setDate("tdsDepDue")} error={tdsErrors.tdsDepDue} />
                <DateField label="Actual Deposit Date" value={tdsDepActual} onChange={setDate("tdsDepActual")} error={tdsErrors.tdsDepActual} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField label="Quarterly Return Due Date" value={tdsRetDue} onChange={setDate("tdsRetDue")} error={tdsErrors.tdsRetDue} />
                <DateField label="Actual Return Filing Date" value={tdsRetActual} onChange={setDate("tdsRetActual")} error={tdsErrors.tdsRetActual} />
              </div>
              <p className="text-xs text-muted">
                Part of a month counts as a full month for TDS interest (1% late deduction, 1.5% late deposit). Both count every calendar month touched, as TRACES does: 30 April to 2 May is two months. Leave both dates of a pair empty to skip that part. Section 234E late return fee is capped at total TDS amount.
              </p>
            </div>
          ) : null}
        </div>

        <div className="lg:sticky lg:top-24">
          {tab === "gst-fee" ? (
            <ResultCard
              title="Total GST Late Fee"
              isEmpty={!feeDatesOk}
              emptyMessage="Enter valid dates to see the result."
              primaryValue={formatINR(gstFeeRes.totalLateFee)}
              animateNumber={gstFeeRes.totalLateFee}
              formatAnimated={(n) => formatINR(n)}
              primarySubtext={
                gstFeeRes.lateDays > 0
                  ? `${gstFeeRes.lateDays} day(s) late @ ₹${gstFeeRes.dailyRate}/day`
                  : "Filed on time — no late fee"
              }
              rows={[
                { label: "Late Days", value: String(gstFeeRes.lateDays) },
                { label: "Daily Fee Rate", value: formatINR(gstFeeRes.dailyRate) },
                { label: "Uncapped Fee", value: formatINR(gstFeeRes.uncappedFee) },
                { label: "Maximum Statutory Cap", value: formatINR(gstFeeRes.capApplied) },
                { label: "CGST Late Fee (50%)", value: formatINR(gstFeeRes.cgstLateFee) },
                { label: "SGST Late Fee (50%)", value: formatINR(gstFeeRes.sgstLateFee) },
                { label: "Total Late Fee", value: formatINR(gstFeeRes.totalLateFee), emphasize: true, tone: "brand" },
              ]}
              copyText={`${returnType} Late Fee: ${formatINR(gstFeeRes.totalLateFee)} (${gstFeeRes.lateDays} days late)`}
              whatsappText={`${returnType} Late Fee (${gstFeeRes.lateDays} days): ${formatINR(gstFeeRes.totalLateFee)}`}
              footer={<TaxConfigNote meta={taxConfig.meta} />}
            />
          ) : null}

          {tab === "gst-interest" ? (
            <ResultCard
              title="GST Interest Payable"
              isEmpty={!intDatesOk}
              emptyMessage="Enter valid dates to see the result."
              primaryValue={formatINR(gstIntRes.interest)}
              animateNumber={gstIntRes.interest}
              formatAnimated={(n) => formatINR(n)}
              primarySubtext={`${gstIntRes.lateDays} day(s) late @ ${gstIntRes.ratePa}% p.a.`}
              rows={[
                { label: "Principal Tax", value: formatINR(gstPrincipal ?? 0) },
                { label: "Days Late", value: String(gstIntRes.lateDays) },
                { label: "Annual Interest Rate", value: `${gstIntRes.ratePa}%` },
                { label: "Interest Payable", value: formatINR(gstIntRes.interest), emphasize: true, tone: "brand" },
                { label: "Total (Principal + Interest)", value: formatINR(gstIntRes.totalPayable), emphasize: true },
              ]}
              copyText={`GST Interest: ${formatINR(gstIntRes.interest)} (${gstIntRes.lateDays} days @ ${gstIntRes.ratePa}% p.a.)`}
              whatsappText={`GST Interest (${gstIntRes.lateDays} days): ${formatINR(gstIntRes.interest)}`}
              footer={<TaxConfigNote meta={taxConfig.meta} />}
            />
          ) : null}

          {tab === "tds" ? (
            <ResultCard
              title="Total TDS Interest & Late Fee"
              isEmpty={!tdsDatesOk}
              emptyMessage="Enter valid dates to see the result."
              primaryValue={formatINR(tdsRes.totalInterestAndFee)}
              animateNumber={tdsRes.totalInterestAndFee}
              formatAnimated={(n) => formatINR(n)}
              primarySubtext="Interest under 201(1A) (398 in the new Act) and late filing fee under 234E (427 in the new Act)"
              rows={[
                {
                  label: `Late Deduction Interest (${tdsRes.lateMonthsDeduction} mo @ ${rules.tdsRules.lateDeductionRatePerMonth}%)`,
                  value: formatINR(tdsRes.interestLateDeduction),
                },
                {
                  label: `Late Deposit Interest (${tdsRes.lateMonthsDeposit} mo @ ${rules.tdsRules.lateDepositRatePerMonth}%)`,
                  value: formatINR(tdsRes.interestLateDeposit),
                },
                {
                  label: `Sec 234E Late Return Fee (${tdsRes.returnLateDays} days @ ₹${rules.tdsRules.lateReturnFeePerDay234E})`,
                  value: formatINR(tdsRes.lateReturnFee234E),
                },
                {
                  label: "Total Interest & Late Fee",
                  value: formatINR(tdsRes.totalInterestAndFee),
                  emphasize: true,
                  tone: "brand",
                },
              ]}
              copyText={`TDS Interest & 234E Fee: ${formatINR(tdsRes.totalInterestAndFee)}`}
              whatsappText={`TDS Interest & 234E Fee: ${formatINR(tdsRes.totalInterestAndFee)}`}
              footer={<TaxConfigNote meta={taxConfig.meta} />}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
