import { roundHalfUp } from "./money";

const r2 = (n: number) => roundHalfUp(n, 2);

/* ---------------------------------- EMI ---------------------------------- */

export interface EmiRow {
  month: number;
  emi: number;
  interest: number;
  principal: number;
  balance: number;
}

export interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayment: number;
  rows: EmiRow[];
}

/** Standard reducing-balance EMI: P x i x (1+i)^n / ((1+i)^n - 1), i = annual rate / 12. */
export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  months: number,
): EmiResult {
  const n = Math.max(1, Math.min(600, Math.floor(months || 0)));
  const p = Math.max(0, principal || 0);
  const i = Math.max(0, annualRatePercent || 0) / 1200;
  const emi =
    i === 0 ? p / n : (p * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);

  const rows: EmiRow[] = [];
  let balance = p;
  for (let m = 1; m <= n; m++) {
    const interest = balance * i;
    const principalPart = Math.min(balance, emi - interest);
    balance = m === n ? 0 : Math.max(0, balance - principalPart);
    rows.push({
      month: m,
      emi: r2(emi),
      interest: r2(interest),
      principal: r2(principalPart),
      balance: r2(balance),
    });
  }
  const totalPayment = r2(emi * n);
  return {
    emi: r2(emi),
    totalInterest: r2(Math.max(0, totalPayment - p)),
    totalPayment,
    rows,
  };
}

/* ----------------------------------- SIP ---------------------------------- */

export interface SipYearRow {
  year: number;
  monthlyInvestment: number;
  invested: number;
  value: number;
}

export interface SipResult {
  invested: number;
  maturity: number;
  gain: number;
  rows: SipYearRow[];
}

/** Monthly SIP compounding monthly (instalment at the start of each month), with an optional yearly step-up. */
export function calculateSip(
  monthly: number,
  annualReturnPercent: number,
  years: number,
  stepUpPercent = 0,
): SipResult {
  const y = Math.max(1, Math.min(50, Math.floor(years || 0)));
  const i = Math.max(0, annualReturnPercent || 0) / 1200;
  const step = Math.max(0, stepUpPercent || 0) / 100;
  let inst = Math.max(0, monthly || 0);
  let balance = 0;
  let invested = 0;
  const rows: SipYearRow[] = [];
  for (let yr = 1; yr <= y; yr++) {
    for (let m = 0; m < 12; m++) {
      balance = (balance + inst) * (1 + i);
      invested += inst;
    }
    rows.push({
      year: yr,
      monthlyInvestment: r2(inst),
      invested: r2(invested),
      value: r2(balance),
    });
    inst *= 1 + step;
  }
  return {
    invested: r2(invested),
    maturity: r2(balance),
    gain: r2(balance - invested),
    rows,
  };
}

/* ------------------------------------ FD ---------------------------------- */

export interface FdResult {
  maturity: number;
  interest: number;
  effectiveYieldPercent: number;
}

/** Compounds `perYear` times a year (4 = quarterly, the usual FD convention). perYear 0 means simple interest. */
export function calculateFd(
  principal: number,
  annualRatePercent: number,
  months: number,
  perYear: 0 | 1 | 2 | 4 | 12,
): FdResult {
  const p = Math.max(0, principal || 0);
  const t = Math.max(0, months || 0) / 12;
  const r = Math.max(0, annualRatePercent || 0) / 100;
  const maturity =
    perYear === 0
      ? p * (1 + r * t)
      : p * Math.pow(1 + r / perYear, perYear * t);
  const interest = maturity - p;
  const eff = p > 0 && t > 0 ? (Math.pow(maturity / p, 1 / t) - 1) * 100 : 0;
  return {
    maturity: r2(maturity),
    interest: r2(interest),
    effectiveYieldPercent: roundHalfUp(eff, 2),
  };
}
