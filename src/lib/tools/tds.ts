import type { TdsSectionConfig } from "@/types/tools";
import { fromPaise, percentOfPaise, toPaise } from "./money";

export type TdsPayeeType = "individualHuf" | "company" | "noPan";

export interface TdsCalculationInput {
  section: TdsSectionConfig;
  payeeType: TdsPayeeType;
  paymentAmount: number;
  alreadyPaidThisYear?: number;
}

export interface TdsCalculationResult {
  applicable: boolean;
  rateUsed: number;
  thresholdAmount: number;
  thresholdBasis: "perPayment" | "annualAggregate";
  aggregateAmount: number;
  thresholdCrossed: boolean;
  catchUpApplied: boolean;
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

  let thresholdCrossed = false;
  let catchUpApplied = false;
  let taxableBaseForTds = 0;

  if (amount > 0) {
    if (thresholdBasis === "annualAggregate") {
      thresholdCrossed = aggregateAmount > thresholdAmount;
      if (thresholdCrossed) {
        if (alreadyPaid <= thresholdAmount && alreadyPaid > 0) {
          // Crossing payment triggers catch-up TDS on prior un-deducted aggregate
          catchUpApplied = true;
          taxableBaseForTds = aggregateAmount;
        } else {
          taxableBaseForTds = amount;
        }
      }
    } else {
      thresholdCrossed = amount > thresholdAmount;
      if (thresholdCrossed) {
        taxableBaseForTds = amount;
      }
    }
  }

  const tdsPaise = taxableBaseForTds > 0 ? percentOfPaise(toPaise(taxableBaseForTds), rateUsed) : 0;
  const amountPaise = toPaise(amount);
  const tdsAmount = fromPaise(tdsPaise);
  const netPayable = fromPaise(Math.max(0, amountPaise - tdsPaise));

  let note = section.notes;
  if (section.code === "192") {
    note = "Salary TDS (Sec 192 / 392) depends on the employee's slab rate and regime choice. Use the Income Tax Calculator to estimate annual slab tax.";
  } else if (!thresholdCrossed && amount > 0) {
    note = `No TDS required: amount is within the ₹${thresholdAmount.toLocaleString("en-IN")} (${thresholdBasis === "annualAggregate" ? "annual aggregate" : "per payment"}) threshold.`;
  } else if (catchUpApplied) {
    note = `Aggregate payments (${aggregateAmount.toLocaleString("en-IN")}) crossed the annual threshold on this payment; catch-up TDS applies on the full aggregate.`;
  }

  return {
    applicable: thresholdCrossed && tdsPaise > 0,
    rateUsed,
    thresholdAmount,
    thresholdBasis,
    aggregateAmount,
    thresholdCrossed,
    catchUpApplied,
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
