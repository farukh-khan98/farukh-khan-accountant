/**
 * Exact money helpers using integer paise (and BigInt for large-value ratios).
 * Avoids floating-point rounding drift for Indian currency up to 15+ digits.
 */

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INR_INT_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function roundHalfUp(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.floor(Math.abs(value) * factor + 0.5 + 1e-12)) / factor;
}

const ZERO_BI = BigInt(0);
const ONE_BI = BigInt(1);
const TWO_BI = BigInt(2);
const HUNDRED_BI = BigInt(100);
const TEN_THOUSAND_BI = BigInt(10000);
const MILLION_BI = BigInt(1000000);

/** Exact half-up rounding for (numerator / denominator) using BigInt. */
export function divRoundHalfUpBigInt(numerator: bigint, denominator: bigint): bigint {
  if (denominator === ZERO_BI) throw new Error("Division by zero");
  const negative = (numerator < ZERO_BI) !== (denominator < ZERO_BI);
  const n = numerator < ZERO_BI ? -numerator : numerator;
  const d = denominator < ZERO_BI ? -denominator : denominator;
  const q = n / d;
  const r = n % d;
  const rounded = r * TWO_BI >= d ? q + ONE_BI : q;
  return negative ? -rounded : rounded;
}

/** Multiply integer paise by a percentage (e.g. 18 or 0.25) with exact half-up rounding. */
export function percentOfPaise(paise: number, ratePercent: number): number {
  if (!Number.isFinite(paise) || !Number.isFinite(ratePercent) || paise === 0 || ratePercent === 0) {
    return 0;
  }
  const scaledRate = BigInt(Math.round(ratePercent * 10000));
  const result = divRoundHalfUpBigInt(BigInt(Math.round(paise)) * scaledRate, MILLION_BI);
  return Number(result);
}

/** Reverse-percentage base extraction: round(totalPaise * 100 / (100 + ratePercent)). */
export function extractBasePaise(totalPaise: number, ratePercent: number): number {
  if (!Number.isFinite(totalPaise) || !Number.isFinite(ratePercent)) return 0;
  if (ratePercent === 0) return Math.round(totalPaise);
  const num = BigInt(Math.round(totalPaise)) * HUNDRED_BI * TEN_THOUSAND_BI;
  const den = HUNDRED_BI * TEN_THOUSAND_BI + BigInt(Math.round(ratePercent * 10000));
  return Number(divRoundHalfUpBigInt(num, den));
}

export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(roundHalfUp(rupees, 2) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

/** Parse a user money string (supports Indian commas, spaces, ₹, INR). Returns null if empty/invalid. */
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "").replace(/^INR/i, "").trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

/** Format an integer or decimal string in Indian grouping while typing (preserves cursor intent & trailing dot). */
export function formatIndianInputString(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return "";
  const dotIdx = cleaned.indexOf(".");
  const intPartRaw = dotIdx >= 0 ? cleaned.slice(0, dotIdx) : cleaned;
  const decPartRaw = dotIdx >= 0 ? cleaned.slice(dotIdx + 1).replace(/\./g, "").slice(0, 2) : null;

  const trimmedInt = intPartRaw.replace(/^0+(?=\d)/, "") || (intPartRaw.length > 0 ? "0" : "");
  let groupedInt = trimmedInt;
  if (trimmedInt.length > 3) {
    const lastThree = trimmedInt.slice(-3);
    const rest = trimmedInt.slice(0, -3);
    groupedInt = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
  }
  return decPartRaw !== null ? `${groupedInt}.${decPartRaw}` : groupedInt;
}

export function formatINR(
  rupees: number,
  options: { symbol?: boolean; decimals?: number } = {},
): string {
  const { symbol = true, decimals = 2 } = options;
  if (!Number.isFinite(rupees)) return symbol ? "₹0.00" : "0.00";
  const rounded = roundHalfUp(rupees, decimals);
  const abs = Math.abs(rounded);
  const formatted = decimals === 0 ? INR_INT_FORMATTER.format(abs) : INR_FORMATTER.format(abs);
  const prefix = rounded < 0 ? "-" : "";
  return `${prefix}${symbol ? "₹" : ""}${formatted}`;
}

export function formatPaiseINR(paise: number, options: { symbol?: boolean; decimals?: number } = {}): string {
  return formatINR(fromPaise(paise), options);
}
