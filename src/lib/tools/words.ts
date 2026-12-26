/**
 * T5: Amount in Words (Indian Numbering System: Thousand, Lakh, Crore, with Arab and Kharab as an option).
 * Uses BigInt paise internally to avoid any floating-point precision errors up to 15+ digits.
 */

export type WordCaseStyle = "title" | "upper" | "sentence";

export interface AmountInWordsOptions {
  caseStyle?: WordCaseStyle;
  includeOnly?: boolean;
  /** Amounts of 100 crore and more: "One Hundred Crore" (as on cheques and in Tally) or "One Arab" */
  largeUnits?: "crore" | "arab";
  majorSingular?: string;
  majorPlural?: string;
  minorSingular?: string;
  minorPlural?: string;
}

const ZERO_BI = BigInt(0);
const ONE_BI = BigInt(1);
const NINETY_NINE_BI = BigInt(99);
const HUNDRED_BI = BigInt(100);
const CRORE_BI = BigInt(10000000);

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const INDIAN_GROUPS: Array<{ divisor: bigint; label: string }> = [
  { divisor: BigInt("10000000000000"), label: "Neel" },
  { divisor: BigInt("100000000000"), label: "Kharab" },
  { divisor: BigInt(1000000000), label: "Arab" },
  { divisor: CRORE_BI, label: "Crore" },
  { divisor: BigInt(100000), label: "Lakh" },
  { divisor: BigInt(1000), label: "Thousand" },
];

function twoDigitsToWords(n: number): string {
  if (n <= 0) return "";
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  if (n <= 0) return "";
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(" ");
}

function integerToIndianWords(num: bigint, useArab: boolean): string {
  if (num === ZERO_BI) return "Zero";
  let remaining = num;
  const parts: string[] = [];

  for (const { divisor, label } of INDIAN_GROUPS) {
    if (!useArab && divisor > CRORE_BI) continue;
    if (remaining >= divisor) {
      const q = remaining / divisor;
      remaining %= divisor;
      if (q > NINETY_NINE_BI && divisor === CRORE_BI) {
        parts.push(`${integerToIndianWords(q, useArab)} ${label}`);
      } else {
        parts.push(`${twoDigitsToWords(Number(q))} ${label}`);
      }
    }
  }

  if (remaining > ZERO_BI) {
    parts.push(threeDigitsToWords(Number(remaining)));
  }

  return parts.join(" ").trim();
}

/** Parse a decimal rupee string safely into BigInt paise (rounds half-up beyond 2 decimals). ".05" and "5." are accepted. */
export function parseAmountToPaiseBigInt(raw: string): { paise: bigint; wasRounded: boolean; negative: boolean } | null {
  const cleaned = raw.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) return null;
  const match = cleaned.match(/^(-)?(\d*)(?:\.(\d*))?$/);
  if (!match || !/\d/.test(cleaned)) return null;
  const negative = Boolean(match[1]);
  const intStr = match[2] || "0";
  if (intStr.length > 15) return null;
  const fracRaw = match[3] ?? "";
  const wasRounded = fracRaw.length > 2;
  const padded = (fracRaw + "00").slice(0, 2);
  let paise = BigInt(intStr) * HUNDRED_BI + BigInt(padded);
  if (wasRounded && Number(fracRaw[2]) >= 5) {
    paise += ONE_BI;
  }
  return { paise, wasRounded, negative };
}

function applyCase(text: string, style: WordCaseStyle): string {
  if (style === "upper") return text.toUpperCase();
  if (style === "sentence") {
    const lower = text.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return text;
}

export function amountToWords(input: bigint | string | number, opts: AmountInWordsOptions = {}): string {
  const {
    caseStyle = "title",
    includeOnly = true,
    largeUnits = "crore",
    majorSingular = "Rupee",
    majorPlural = "Rupees",
    minorSingular = "Paisa",
    minorPlural = "Paise",
  } = opts;

  let paiseVal: bigint;
  let isNegative = false;

  if (typeof input === "bigint") {
    isNegative = input < ZERO_BI;
    paiseVal = isNegative ? -input : input;
  } else {
    const parsed = parseAmountToPaiseBigInt(String(input));
    if (!parsed) return "";
    isNegative = parsed.negative && parsed.paise > ZERO_BI;
    paiseVal = parsed.paise;
  }

  const rupees = paiseVal / HUNDRED_BI;
  const paise = Number(paiseVal % HUNDRED_BI);
  const onlySuffix = includeOnly ? " Only" : "";

  let rawWords = "";
  if (rupees === ZERO_BI && paise === 0) {
    rawWords = `Zero ${majorPlural}${onlySuffix}`;
  } else if (rupees === ZERO_BI && paise > 0) {
    const minorUnit = paise === 1 ? minorSingular : minorPlural;
    rawWords = `${twoDigitsToWords(paise)} ${minorUnit}${onlySuffix}`;
  } else {
    const majorUnit = rupees === ONE_BI ? majorSingular : majorPlural;
    const rupeePart = `${integerToIndianWords(rupees, largeUnits === "arab")} ${majorUnit}`;
    if (paise > 0) {
      const minorUnit = paise === 1 ? minorSingular : minorPlural;
      rawWords = `${rupeePart} and ${twoDigitsToWords(paise)} ${minorUnit}${onlySuffix}`;
    } else {
      rawWords = `${rupeePart}${onlySuffix}`;
    }
  }

  if (isNegative) rawWords = `Minus ${rawWords}`;
  return applyCase(rawWords, caseStyle);
}

export function formatIndianBigIntRupees(paise: bigint): string {
  const neg = paise < ZERO_BI;
  const abs = neg ? -paise : paise;
  const rupeesStr = (abs / HUNDRED_BI).toString();
  const paiseStr = (abs % HUNDRED_BI).toString().padStart(2, "0");
  let grouped = rupeesStr;
  if (rupeesStr.length > 3) {
    const last3 = rupeesStr.slice(-3);
    const rest = rupeesStr.slice(0, -3);
    grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
  }
  return `${neg ? "-" : ""}₹${grouped}.${paiseStr}`;
}
