import type { IncomeTaxYearConfig, RebateRule, SurchargeBand, TaxSlab } from "@/types/tools";
import { roundHalfUp } from "./money";

export type AgeBracketId = "below60" | "60to80" | "above80";

export interface HraInput {
  basicSalary: number;
  hraReceived: number;
  rentPaid: number;
  isMetro: boolean;
}

export interface IncomeTaxInput {
  yearConfig: IncomeTaxYearConfig;
  ageBracket: AgeBracketId;
  grossSalary: number;
  otherIncome: number;
  sec80C?: number;
  sec80D?: number;
  sec80CCD1B?: number;
  employerNps80CCD2?: number;
  /** Yearly Basic + DA; the employer NPS deduction is limited to a percentage of it */
  basicPlusDa?: number;
  homeLoanInterest24b?: number;
  hra?: HraInput;
}

export interface SlabBreakdownRow {
  rangeLabel: string;
  taxableAmount: number;
  rate: number;
  tax: number;
}

export interface RegimeTaxBreakdown {
  regime: "new" | "old";
  grossIncome: number;
  standardDeduction: number;
  hraExemption: number;
  otherDeductions: number;
  totalDeductions: number;
  taxableIncome: number;
  slabBreakdown: SlabBreakdownRow[];
  slabTax: number;
  rebate: number;
  marginalReliefOnRebate: number;
  taxAfterRebate: number;
  surcharge: number;
  surchargeMarginalRelief: number;
  cess: number;
  totalTax: number;
  effectiveRatePercent: number;
}

export interface IncomeTaxComparisonResult {
  /** Employer NPS allowed after the Basic + DA limit */
  employerNpsAllowed: { new: number; old: number };
  newRegime: RegimeTaxBreakdown;
  oldRegime: RegimeTaxBreakdown;
  recommended: "new" | "old" | "equal";
  savings: number;
}

/** Taxable income and the final tax are both rounded to the nearest ₹10 (sections 288A and 288B). */
const roundToTen = (n: number) => roundHalfUp(n / 10, 0) * 10;

export function calculateHraExemption(hra: HraInput | undefined, metroPercent: number, nonMetroPercent: number): number {
  if (!hra || hra.basicSalary <= 0 || hra.hraReceived <= 0 || hra.rentPaid <= 0) return 0;
  const rentMinus10Pct = Math.max(0, hra.rentPaid - hra.basicSalary * 0.1);
  const cityCap = hra.basicSalary * ((hra.isMetro ? metroPercent : nonMetroPercent) / 100);
  return roundHalfUp(Math.max(0, Math.min(hra.hraReceived, rentMinus10Pct, cityCap)), 0);
}

function computeSlabTax(taxableIncome: number, slabs: TaxSlab[]): { slabTax: number; rows: SlabBreakdownRow[] } {
  let prevLimit = 0;
  let slabTax = 0;
  const rows: SlabBreakdownRow[] = [];

  for (const slab of slabs) {
    const upper = slab.upto;
    const width = upper === null ? Math.max(0, taxableIncome - prevLimit) : Math.max(0, Math.min(taxableIncome, upper) - prevLimit);
    const tax = roundHalfUp((width * slab.rate) / 100, 2);
    const label =
      upper === null
        ? `Above ₹${prevLimit.toLocaleString("en-IN")}`
        : `₹${prevLimit.toLocaleString("en-IN")} – ₹${upper.toLocaleString("en-IN")}`;
    rows.push({
      rangeLabel: label,
      taxableAmount: width,
      rate: slab.rate,
      tax,
    });
    slabTax += tax;
    if (upper !== null) prevLimit = upper;
  }

  return { slabTax: roundHalfUp(slabTax, 2), rows };
}

function applyRebate(
  taxableIncome: number,
  slabTax: number,
  rebateRule: RebateRule,
): { rebate: number; marginalRelief: number; taxAfterRebate: number } {
  if (taxableIncome <= rebateRule.limit) {
    const rebate = Math.min(slabTax, rebateRule.maxAmount);
    return { rebate: roundHalfUp(rebate, 2), marginalRelief: 0, taxAfterRebate: roundHalfUp(Math.max(0, slabTax - rebate), 2) };
  }

  if (rebateRule.marginalRelief) {
    const excessIncome = taxableIncome - rebateRule.limit;
    if (slabTax > excessIncome) {
      const marginalRelief = roundHalfUp(slabTax - excessIncome, 2);
      return { rebate: 0, marginalRelief, taxAfterRebate: roundHalfUp(excessIncome, 2) };
    }
  }

  return { rebate: 0, marginalRelief: 0, taxAfterRebate: slabTax };
}

function computeSurcharge(
  taxableIncome: number,
  taxAfterRebate: number,
  slabs: TaxSlab[],
  rebateRule: RebateRule,
  bands: SurchargeBand[],
  capPercent?: number,
): { surcharge: number; marginalRelief: number } {
  if (taxAfterRebate <= 0 || !bands.length) return { surcharge: 0, marginalRelief: 0 };

  let activeBand: SurchargeBand | null = null;
  for (const b of bands) {
    if (taxableIncome > b.above && (b.upto === null || taxableIncome <= b.upto)) {
      activeBand = b;
      break;
    }
  }
  if (!activeBand) return { surcharge: 0, marginalRelief: 0 };

  const effectiveRate = capPercent !== undefined ? Math.min(activeBand.rate, capPercent) : activeBand.rate;
  const rawSurcharge = roundHalfUp((taxAfterRebate * effectiveRate) / 100, 2);

  // Marginal relief at band threshold `activeBand.above`
  const threshold = activeBand.above;
  const { slabTax: taxAtThresholdRaw } = computeSlabTax(threshold, slabs);
  const { taxAfterRebate: taxAtThreshold } = applyRebate(threshold, taxAtThresholdRaw, rebateRule);
  let prevBandRate = 0;
  for (const b of bands) {
    if (threshold > b.above && (b.upto === null || threshold <= b.upto)) {
      prevBandRate = capPercent !== undefined ? Math.min(b.rate, capPercent) : b.rate;
      break;
    }
  }
  const surchargeAtThreshold = roundHalfUp((taxAtThreshold * prevBandRate) / 100, 2);
  const maxAllowedTotalBeforeCess = taxAtThreshold + surchargeAtThreshold + (taxableIncome - threshold);
  const currentTotalBeforeCess = taxAfterRebate + rawSurcharge;

  if (currentTotalBeforeCess > maxAllowedTotalBeforeCess) {
    const marginalRelief = roundHalfUp(currentTotalBeforeCess - maxAllowedTotalBeforeCess, 2);
    const finalSurcharge = roundHalfUp(Math.max(0, rawSurcharge - marginalRelief), 2);
    return { surcharge: finalSurcharge, marginalRelief };
  }

  return { surcharge: rawSurcharge, marginalRelief: 0 };
}

function computeSingleRegime(
  regime: "new" | "old",
  grossIncome: number,
  standardDeduction: number,
  hraExemption: number,
  otherDeductions: number,
  slabs: TaxSlab[],
  rebateRule: RebateRule,
  surchargeBands: SurchargeBand[],
  cessPercent: number,
  surchargeCap?: number,
): RegimeTaxBreakdown {
  const totalDeductions = Math.min(grossIncome, standardDeduction + hraExemption + otherDeductions);
  const taxableIncome = Math.max(0, roundToTen(grossIncome - totalDeductions));

  const { slabTax, rows } = computeSlabTax(taxableIncome, slabs);
  const { rebate, marginalRelief: marginalReliefOnRebate, taxAfterRebate } = applyRebate(taxableIncome, slabTax, rebateRule);
  const { surcharge, marginalRelief: surchargeMarginalRelief } = computeSurcharge(
    taxableIncome,
    taxAfterRebate,
    slabs,
    rebateRule,
    surchargeBands,
    surchargeCap,
  );
  const cess = roundHalfUp(((taxAfterRebate + surcharge) * cessPercent) / 100, 2);
  const totalTax = roundToTen(taxAfterRebate + surcharge + cess);
  const effectiveRatePercent = grossIncome > 0 ? roundHalfUp((totalTax / grossIncome) * 100, 2) : 0;

  return {
    regime,
    grossIncome,
    standardDeduction: Math.min(grossIncome, standardDeduction),
    hraExemption,
    otherDeductions,
    totalDeductions,
    taxableIncome,
    slabBreakdown: rows,
    slabTax,
    rebate,
    marginalReliefOnRebate,
    taxAfterRebate,
    surcharge,
    surchargeMarginalRelief,
    cess,
    totalTax,
    effectiveRatePercent,
  };
}

export function calculateIncomeTax(input: IncomeTaxInput): IncomeTaxComparisonResult {
  const { yearConfig, ageBracket } = input;
  const grossSalary = Math.max(0, input.grossSalary || 0);
  const otherIncome = Math.max(0, input.otherIncome || 0);
  const grossIncome = grossSalary + otherIncome;

  const employerNps = Math.max(0, input.employerNps80CCD2 || 0);
  const basicPlusDa = Math.min(grossSalary, Math.max(0, input.basicPlusDa || 0));
  const npsAllowed = (percent: number) => Math.min(employerNps, roundHalfUp((basicPlusDa * percent) / 100, 0));
  const employerNpsAllowed = {
    new: npsAllowed(yearConfig.newRegime.employerNpsPercent),
    old: npsAllowed(yearConfig.oldRegime.employerNpsPercent),
  };

  // New regime
  const newStdDed = grossSalary > 0 ? Math.min(grossSalary, yearConfig.newRegime.standardDeduction) : 0;
  const newRegime = computeSingleRegime(
    "new",
    grossIncome,
    newStdDed,
    0,
    employerNpsAllowed.new,
    yearConfig.newRegime.slabs,
    yearConfig.newRegime.rebate,
    yearConfig.surchargeBands,
    yearConfig.cessPercent,
    yearConfig.surchargeCapNewRegime,
  );

  // Old regime
  const oldStdDed = grossSalary > 0 ? Math.min(grossSalary, yearConfig.oldRegime.standardDeduction) : 0;
  const hraExemption = Math.min(
    grossSalary,
    calculateHraExemption(input.hra, yearConfig.hraMetroPercent, yearConfig.hraNonMetroPercent),
  );
  const limits = yearConfig.oldRegime.deductionLimits;
  const d80c = Math.min(Math.max(0, input.sec80C || 0), limits.sec80C);
  const d80d = Math.min(Math.max(0, input.sec80D || 0), limits.sec80D);
  const d80ccd1b = Math.min(Math.max(0, input.sec80CCD1B || 0), limits.sec80CCD1B);
  const d24b = Math.min(Math.max(0, input.homeLoanInterest24b || 0), limits.sec24b);
  const oldOtherDeductions = d80c + d80d + d80ccd1b + d24b + employerNpsAllowed.old;

  const bracket =
    yearConfig.oldRegime.ageBrackets.find((b) => b.id === ageBracket) ?? yearConfig.oldRegime.ageBrackets[0];

  const oldRegime = computeSingleRegime(
    "old",
    grossIncome,
    oldStdDed,
    hraExemption,
    oldOtherDeductions,
    bracket.slabs,
    yearConfig.oldRegime.rebate,
    yearConfig.surchargeBands,
    yearConfig.cessPercent,
  );

  let recommended: "new" | "old" | "equal" = "equal";
  let savings = 0;
  if (newRegime.totalTax < oldRegime.totalTax) {
    recommended = "new";
    savings = oldRegime.totalTax - newRegime.totalTax;
  } else if (oldRegime.totalTax < newRegime.totalTax) {
    recommended = "old";
    savings = newRegime.totalTax - oldRegime.totalTax;
  }

  return { newRegime, oldRegime, recommended, savings, employerNpsAllowed };
}
