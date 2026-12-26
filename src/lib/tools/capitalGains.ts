import { roundHalfUp } from "./money";

/**
 * Capital-gains rates used by the calculator (post 23 July 2024 regime, as in the Finance (No. 2) Act 2024).
 * These are shown on screen with the "not reviewed by a Chartered Accountant" note until the owner's CA approves them.
 */
export const CAPITAL_GAINS_RATES = {
  label: "Rates as per Finance (No. 2) Act 2024 onwards",
  equity: {
    shortTermRate: 20,
    longTermRate: 12.5,
    longTermMonths: 12,
    ltcgExemption: 125000,
  },
  other: { longTermRate: 12.5, longTermMonths: 24 },
  cessPercent: 4,
};

export type CapitalAssetType = "equity" | "other";

export interface CapitalGainsInput {
  assetType: CapitalAssetType;
  purchasePrice: number;
  salePrice: number;
  /** Brokerage, stamp duty, improvement cost and similar */
  expenses: number;
  holdingMonths: number;
  /** For short-term gains on non-equity assets, taxed at the person's slab rate */
  slabRatePercent: number;
}

export interface CapitalGainsResult {
  gain: number;
  term: "short" | "long";
  ratePercent: number;
  exemption: number;
  taxableGain: number;
  tax: number;
  cess: number;
  totalTax: number;
  netProceeds: number;
  rule: string;
}

export function calculateCapitalGains(
  input: CapitalGainsInput,
  rates = CAPITAL_GAINS_RATES,
): CapitalGainsResult {
  const gain =
    (input.salePrice || 0) -
    (input.purchasePrice || 0) -
    Math.max(0, input.expenses || 0);
  const months = Math.max(0, input.holdingMonths || 0);
  const isEquity = input.assetType === "equity";
  const longThreshold = isEquity
    ? rates.equity.longTermMonths
    : rates.other.longTermMonths;
  const term: "short" | "long" = months > longThreshold ? "long" : "short";

  let ratePercent: number;
  let exemption = 0;
  let rule: string;
  if (isEquity) {
    if (term === "long") {
      ratePercent = rates.equity.longTermRate;
      exemption = rates.equity.ltcgExemption;
      rule =
        "Section 112A (198 in the new Act): long-term gain on listed equity / equity funds, with an annual exemption";
    } else {
      ratePercent = rates.equity.shortTermRate;
      rule = "Section 111A (196 in the new Act): short-term gain on listed equity / equity funds";
    }
  } else if (term === "long") {
    ratePercent = rates.other.longTermRate;
    rule =
      "Section 112 (197 in the new Act): long-term gain on property, gold and other assets (no indexation)";
  } else {
    ratePercent = Math.max(0, input.slabRatePercent || 0);
    rule =
      "Short-term gain on other assets is added to income and taxed at your slab rate";
  }

  const positive = Math.max(0, gain);
  const taxableGain = Math.max(0, positive - exemption);
  const tax = roundHalfUp((taxableGain * ratePercent) / 100, 2);
  const cess = roundHalfUp((tax * rates.cessPercent) / 100, 2);
  const totalTax = roundHalfUp(tax + cess, 2);
  return {
    gain: roundHalfUp(gain, 2),
    term,
    ratePercent,
    exemption: Math.min(exemption, positive),
    taxableGain: roundHalfUp(taxableGain, 2),
    tax,
    cess,
    totalTax,
    netProceeds: roundHalfUp(
      (input.salePrice || 0) - Math.max(0, input.expenses || 0) - totalTax,
      2,
    ),
    rule,
  };
}
