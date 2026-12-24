import type { TdsSectionConfig } from "@/types/tools";
import { fromPaise, percentOfPaise, toPaise } from "./money";

export type TdsPayeeType = "individualHuf" | "company" | "noPan";

export interface TdsCalculationInput {
  section: TdsSectionConfig;
  payeeType: TdsPayeeType;
  paymentAmount: number;
  alreadyPaidThisYear?: number;
  /** TDS already deducted on those earlier payments, so a catch-up does not charge it twice */
  alreadyDeductedThisYear?: number;
}

export interface TdsCalculationResult {
  applicable: boolean;
  rateUsed: number;
  thresholdAmount: number;
  thresholdBasis: "perPayment" | "annualAggregate";
  aggregateAmount: number;
  singlePaymentLimit: number | null;
  thresholdCrossed: boolean;
  /** Crossed only because this one payment is above the single-payment limit */
  singlePaymentCrossed: boolean;
  catchUpApplied: boolean;
  /** Earlier TDS taken off the catch-up amount */
  tdsAdjusted: number;
  taxableBaseForTds: number;
  tdsAmount: number;
  netPayable: number;
  catchUpExceedsCurrent: boolean;
  oldSection: string;
  newSection: string;
  depositDue: string;
  returnForm: string;
  note: string;
}

/** Salary TDS follows the employee's income-tax slabs, so no single rate or limit applies. */
export const isSlabBasedSection = (section: TdsSectionConfig) => section.code === "192";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The section's limit in words, e.g. "₹30,000 per payment or ₹1,00,000 a year". */
export function tdsLimitLabel(section: TdsSectionConfig): string {
  if (isSlabBasedSection(section)) return "By income-tax slab";
  const { amount, basis, singlePayment } = section.threshold;
  if (basis === "perPayment") return `${inr(amount)} per payment`;
  return singlePayment ? `${inr(singlePayment)} per payment or ${inr(amount)} a year` : `${inr(amount)} a year`;
}

/** Earlier payments are taxed together with the payment that crosses the yearly limit. */
export const needsCatchUp = (section: TdsSectionConfig, amount: number, alreadyPaid: number) =>
  section.threshold.basis === "annualAggregate" &&
  alreadyPaid > 0 &&
  alreadyPaid <= section.threshold.amount &&
  alreadyPaid + amount > section.threshold.amount;

export function calculateTds(input: TdsCalculationInput): TdsCalculationResult {
  const { section, payeeType } = input;
  const amount = Math.max(0, input.paymentAmount || 0);
  const alreadyPaid = Math.max(0, input.alreadyPaidThisYear || 0);

  let rateUsed = section.payeeRates[payeeType];
  if (payeeType === "noPan" && section.enforceMinNoPanRate) {
    rateUsed = Math.max(rateUsed, 20);
  }

  const aggregateAmount = fromPaise(toPaise(alreadyPaid) + toPaise(amount));
  const thresholdAmount = section.threshold.amount;
  const thresholdBasis = section.threshold.basis;
  const singlePaymentLimit = section.threshold.singlePayment ?? null;

  let thresholdCrossed = false;
  let singlePaymentCrossed = false;
  let catchUpApplied = false;
  let taxableBaseForTds = 0;

  if (amount > 0) {
    if (thresholdBasis === "annualAggregate") {
      thresholdCrossed = aggregateAmount > thresholdAmount;
      if (thresholdCrossed) {
        if (needsCatchUp(section, amount, alreadyPaid)) {
          // Crossing payment triggers catch-up TDS on prior un-deducted aggregate
          catchUpApplied = true;
          taxableBaseForTds = aggregateAmount;
        } else {
          taxableBaseForTds = amount;
        }
      } else if (singlePaymentLimit !== null && amount > singlePaymentLimit) {
        // This payment alone is above the single-payment limit; earlier small payments stay untaxed
        thresholdCrossed = true;
        singlePaymentCrossed = true;
        taxableBaseForTds = amount;
      }
    } else {
      thresholdCrossed = amount > thresholdAmount;
      if (thresholdCrossed) {
        taxableBaseForTds = amount;
      }
    }
  }

  const grossTdsPaise = taxableBaseForTds > 0 ? percentOfPaise(toPaise(taxableBaseForTds), rateUsed) : 0;
  const adjustedPaise = catchUpApplied ? Math.min(grossTdsPaise, toPaise(Math.max(0, input.alreadyDeductedThisYear || 0))) : 0;
  const tdsPaise = grossTdsPaise - adjustedPaise;
  const amountPaise = toPaise(amount);
  const tdsAmount = fromPaise(tdsPaise);
  const netPayable = fromPaise(Math.max(0, amountPaise - tdsPaise));

  let note = section.notes;
  if (isSlabBasedSection(section)) {
    note = "Salary TDS (Sec 192 / 392) depends on the employee's slab rate and regime choice. Use the Income Tax Calculator to estimate annual slab tax.";
  } else if (!thresholdCrossed && amount > 0) {
    note = `No TDS required: the amount is within the ₹${thresholdAmount.toLocaleString("en-IN")} (${thresholdBasis === "annualAggregate" ? "annual aggregate" : "per payment"}) limit${singlePaymentLimit !== null ? ` and the ₹${singlePaymentLimit.toLocaleString("en-IN")} single-payment limit` : ""}.`;
  } else if (singlePaymentCrossed && singlePaymentLimit !== null) {
    note = `This payment is above the ₹${singlePaymentLimit.toLocaleString("en-IN")} single-payment limit, so TDS applies to it even though the yearly total is within ₹${thresholdAmount.toLocaleString("en-IN")}.`;
  } else if (catchUpApplied) {
    note = `Aggregate payments (${aggregateAmount.toLocaleString("en-IN")}) crossed the annual threshold on this payment; catch-up TDS applies on the full aggregate${adjustedPaise > 0 ? ", less the TDS you already deducted" : ""}.`;
  }

  return {
    applicable: thresholdCrossed && tdsPaise > 0,
    rateUsed,
    thresholdAmount,
    thresholdBasis,
    aggregateAmount,
    singlePaymentLimit,
    thresholdCrossed,
    singlePaymentCrossed,
    catchUpApplied,
    tdsAdjusted: fromPaise(adjustedPaise),
    taxableBaseForTds,
    tdsAmount,
    netPayable,
    catchUpExceedsCurrent: tdsPaise > amountPaise,
    oldSection: section.oldSection,
    newSection: section.newSection,
    depositDue: section.depositDue,
    returnForm: section.returnForm,
    note,
  };
}

export function searchTdsSections(sections: TdsSectionConfig[], query: string): TdsSectionConfig[] {
  const q = query.trim().toLowerCase();
  if (!q) return sections;
  return sections.filter((s) => {
    const haystack = [s.code, s.oldSection, s.newSection, s.nature, ...s.keywords].join(" ").toLowerCase();
    return haystack.includes(q);
  });
}
