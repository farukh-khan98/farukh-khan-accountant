import type { InterestFeeRulesConfig } from "@/types/tools";
import { roundHalfUp } from "./money";

const MS_PER_DAY = 86_400_000;

export function parseIsoDateUtc(dateStr: string): Date | null {
  const m = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return d;
}

/** Count calendar delay days across months, years, and leap years. */
export function countLateDays(dueDateStr: string, actualDateStr: string, dueDateCountsAsLate = false): number {
  const due = parseIsoDateUtc(dueDateStr);
  const actual = parseIsoDateUtc(actualDateStr);
  if (!due || !actual) return 0;
  const diffDays = Math.round((actual.getTime() - due.getTime()) / MS_PER_DAY);
  if (diffDays <= 0) return 0;
  return dueDateCountsAsLate ? diffDays + 1 : diffDays;
}

/** Count months between two dates, day to day. TDS interest uses `countCalendarMonthsTouched` instead, as TRACES does. */
export function countLateMonths(dueDateStr: string, actualDateStr: string, partMonthCountsAsFull = true): number {
  const due = parseIsoDateUtc(dueDateStr);
  const actual = parseIsoDateUtc(actualDateStr);
  if (!due || !actual || actual.getTime() <= due.getTime()) return 0;

  let months = (actual.getUTCFullYear() - due.getUTCFullYear()) * 12 + (actual.getUTCMonth() - due.getUTCMonth());
  const dayDiff = actual.getUTCDate() - due.getUTCDate();

  if (partMonthCountsAsFull) {
    if (dayDiff > 0 || months === 0) {
      // Any fraction of a month counts as a full month.
      months += 1;
    } else if (dayDiff === 0 && actual.getTime() > due.getTime()) {
      // Exact calendar month anniversary (e.g., 7 Apr -> 7 May = 1 month; 7 Apr -> 8 May = 2 months)
      months = Math.max(1, months);
    }
  } else {
    if (dayDiff < 0) months = Math.max(0, months - 1);
  }

  return Math.max(1, months);
}

/** Count every calendar month touched from one date to another (30 Apr to 10 Jun = April, May, June = 3), as TRACES does. */
export function countCalendarMonthsTouched(fromStr: string, toStr: string): number {
  const from = parseIsoDateUtc(fromStr);
  const to = parseIsoDateUtc(toStr);
  if (!from || !to || to.getTime() < from.getTime()) return 0;
  return (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth()) + 1;
}

export interface GstLateFeeResult {
  lateDays: number;
  dailyRate: number;
  uncappedFee: number;
  capApplied: number;
  totalLateFee: number;
  cgstLateFee: number;
  sgstLateFee: number;
}

export function calculateGstLateFee(
  rules: InterestFeeRulesConfig,
  params: {
    returnType: "GSTR-1" | "GSTR-3B";
    dueDate: string;
    filingDate: string;
    isNil: boolean;
    turnoverBandId: string;
  },
): GstLateFeeResult {
  const rule = rules.gstLateFee.find((r) => r.returnType === params.returnType) ?? rules.gstLateFee[0];
  const lateDays = countLateDays(params.dueDate, params.filingDate, rules.gstInterest.dueDateCountsAsLate);
  if (!rule || lateDays <= 0) {
    return { lateDays: 0, dailyRate: 0, uncappedFee: 0, capApplied: 0, totalLateFee: 0, cgstLateFee: 0, sgstLateFee: 0 };
  }

  const dailyRate = params.isNil ? rule.nilPerDay : rule.nonNilPerDay;
  const band = rule.turnoverBands.find((b) => b.id === params.turnoverBandId) ?? rule.turnoverBands[0];
  const capApplied = params.isNil ? rule.nilMaxCap : (band?.maxCap ?? rule.nilMaxCap);
  const uncappedFee = lateDays * dailyRate;
  const totalLateFee = Math.min(uncappedFee, capApplied);

  return {
    lateDays,
    dailyRate,
    uncappedFee,
    capApplied,
    totalLateFee,
    cgstLateFee: roundHalfUp(totalLateFee / 2, 2),
    sgstLateFee: roundHalfUp(totalLateFee / 2, 2),
  };
}

export interface GstInterestResult {
  lateDays: number;
  ratePa: number;
  interest: number;
  totalPayable: number;
}

export function calculateGstInterest(
  rules: InterestFeeRulesConfig,
  params: {
    principal: number;
    dueDate: string;
    paidDate: string;
    kind: "latePayment" | "wrongItc";
  },
): GstInterestResult {
  const principal = Math.max(0, params.principal || 0);
  const lateDays = countLateDays(params.dueDate, params.paidDate, rules.gstInterest.dueDateCountsAsLate);
  const ratePa = params.kind === "wrongItc" ? rules.gstInterest.wrongItcRatePa : rules.gstInterest.latePaymentRatePa;
  if (principal <= 0 || lateDays <= 0) {
    return { lateDays, ratePa, interest: 0, totalPayable: principal };
  }
  const interest = roundHalfUp((principal * ratePa * lateDays) / (100 * rules.gstInterest.daysInYear), 2);
  return {
    lateDays,
    ratePa,
    interest,
    totalPayable: roundHalfUp(principal + interest, 2),
  };
}

export interface TdsInterestFeeResult {
  lateMonthsDeduction: number;
  lateMonthsDeposit: number;
  interestLateDeduction: number;
  interestLateDeposit: number;
  returnLateDays: number;
  lateReturnFee234E: number;
  totalInterestAndFee: number;
}

export function calculateTdsInterestAndFee(
  rules: InterestFeeRulesConfig,
  params: {
    tdsAmount: number;
    deductionDueDate?: string;
    actualDeductionDate?: string;
    depositDueDate?: string;
    actualDepositDate?: string;
    returnDueDate?: string;
    actualReturnFilingDate?: string;
  },
): TdsInterestFeeResult {
  const tds = Math.max(0, params.tdsAmount || 0);
  const partFull = rules.tdsRules.partMonthCountsAsFull;

  const monthsBetween = (from: string, to: string) =>
    partFull ? countCalendarMonthsTouched(from, to) : countLateMonths(from, to, false);

  const lateMonthsDeduction =
    params.deductionDueDate && params.actualDeductionDate && countLateDays(params.deductionDueDate, params.actualDeductionDate) > 0
      ? monthsBetween(params.deductionDueDate, params.actualDeductionDate)
      : 0;

  // Late only after the deposit due date, but the interest then runs from the day the tax was deducted.
  const depositIsLate =
    Boolean(params.depositDueDate && params.actualDepositDate) &&
    countLateDays(params.depositDueDate!, params.actualDepositDate!) > 0;
  const lateMonthsDeposit =
    depositIsLate && params.actualDeductionDate ? monthsBetween(params.actualDeductionDate, params.actualDepositDate!) : 0;

  const interestLateDeduction =
    tds > 0 && lateMonthsDeduction > 0
      ? roundHalfUp((tds * rules.tdsRules.lateDeductionRatePerMonth * lateMonthsDeduction) / 100, 2)
      : 0;

  const interestLateDeposit =
    tds > 0 && lateMonthsDeposit > 0
      ? roundHalfUp((tds * rules.tdsRules.lateDepositRatePerMonth * lateMonthsDeposit) / 100, 2)
      : 0;

  const returnLateDays =
    params.returnDueDate && params.actualReturnFilingDate
      ? countLateDays(params.returnDueDate, params.actualReturnFilingDate, false)
      : 0;

  const raw234E = returnLateDays * rules.tdsRules.lateReturnFeePerDay234E;
  const lateReturnFee234E = rules.tdsRules.capAtTdsAmount ? Math.min(raw234E, tds) : raw234E;

  return {
    lateMonthsDeduction,
    lateMonthsDeposit,
    interestLateDeduction,
    interestLateDeposit,
    returnLateDays,
    lateReturnFee234E,
    totalInterestAndFee: roundHalfUp(interestLateDeduction + interestLateDeposit + lateReturnFee234E, 2),
  };
}
