import { roundHalfUp } from "./money";

const r2 = (n: number) => roundHalfUp(n, 2);

/** Cities where the HRA limit is 50% of salary. The Income-tax Rules, 2026 added the last four from 1 April 2026. */
export const hraMetroCities = (fy: string): string =>
  fy >= "2026-27" ? "Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune, Ahmedabad" : "Delhi, Mumbai, Kolkata, Chennai";

/** Monthly wage limit for compulsory PF, raised from Rs 15,000 on 17 September 2026 (S.O. 5109(E)). */
export const PF_WAGE_CEILING = 25000;

export interface HraInput {
  /** Basic salary plus dearness allowance, per month */
  basicDaMonthly: number;
  hraReceivedMonthly: number;
  rentPaidMonthly: number;
  metro: boolean;
}

export interface HraResult {
  /** Annual figures */
  actualHra: number;
  rentMinusTenPercent: number;
  percentOfSalary: number;
  exempt: number;
  taxable: number;
  percentUsed: number;
}

/** HRA exemption (old regime): least of actual HRA, rent paid less 10% of salary, and 50% (metro) or 40% of salary. */
export function calculateHra(input: HraInput): HraResult {
  const basic = Math.max(0, input.basicDaMonthly || 0) * 12;
  const hra = Math.max(0, input.hraReceivedMonthly || 0) * 12;
  const rent = Math.max(0, input.rentPaidMonthly || 0) * 12;
  const percentUsed = input.metro ? 50 : 40;
  const rentMinus = Math.max(0, rent - basic * 0.1);
  const pct = (basic * percentUsed) / 100;
  const exempt = Math.min(hra, rentMinus, pct);
  return {
    actualHra: r2(hra),
    rentMinusTenPercent: r2(rentMinus),
    percentOfSalary: r2(pct),
    exempt: r2(exempt),
    taxable: r2(Math.max(0, hra - exempt)),
    percentUsed,
  };
}

export interface CtcInput {
  annualCtc: number;
  basicPercentOfCtc: number;
  hraPercentOfBasic: number;
  /** true: PF on the statutory wage ceiling; false: on the full basic */
  pfOnCeiling: boolean;
  /** Professional tax per year, as per the state */
  professionalTaxYearly: number;
}

export interface CtcResult {
  basic: number;
  hra: number;
  employerPf: number;
  specialAllowance: number;
  grossSalary: number;
  employeePf: number;
  professionalTax: number;
  inHandYearly: number;
  inHandMonthly: number;
  /** basic, HRA and employer PF together are more than the CTC, so the split cannot be right */
  overCtc: boolean;
}

/** CTC to take-home before income tax (TDS). Employer PF is part of CTC and not paid out; special allowance is the balancing figure. */
export function calculateCtc(input: CtcInput): CtcResult {
  const ctc = Math.max(0, input.annualCtc || 0);
  const basic =
    (ctc * Math.min(100, Math.max(0, input.basicPercentOfCtc || 0))) / 100;
  const hra =
    (basic * Math.min(100, Math.max(0, input.hraPercentOfBasic || 0))) / 100;
  const pfBaseYearly = input.pfOnCeiling ? Math.min(basic, PF_WAGE_CEILING * 12) : basic;
  const employerPf = pfBaseYearly * 0.12;
  const employeePf = pfBaseYearly * 0.12;
  const gross = ctc - employerPf;
  const special = Math.max(0, gross - basic - hra);
  const pt = Math.max(0, input.professionalTaxYearly || 0);
  const inHand = Math.max(0, gross - employeePf - pt);
  return {
    basic: r2(basic),
    hra: r2(hra),
    employerPf: r2(employerPf),
    specialAllowance: r2(special),
    grossSalary: r2(gross),
    employeePf: r2(employeePf),
    professionalTax: r2(pt),
    inHandYearly: r2(inHand),
    inHandMonthly: r2(inHand / 12),
    overCtc: basic + hra + employerPf > ctc + 0.5,
  };
}
