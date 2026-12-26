import { describe, expect, it } from "vitest";
import { formatINR, formatIndianInputString, parseMoney, roundHalfUp } from "./money";
import { amountToWords } from "./words";
import { calculateGst } from "./gst";

describe("money helpers", () => {
  it("rounds half-up accurately", () => {
    expect(roundHalfUp(10.005, 2)).toBe(10.01);
    expect(roundHalfUp(10.004, 2)).toBe(10);
  });

  it("formats Indian grouping", () => {
    expect(formatINR(1234567.89)).toBe("₹12,34,567.89");
    expect(formatIndianInputString("1234567.89")).toBe("12,34,567.89");
    expect(parseMoney("₹ 12,34,567.89")).toBe(1234567.89);
    expect(parseMoney("")).toBeNull();
  });
});

describe("T5 amountToWords", () => {
  it("matches all spec cases", () => {
    expect(amountToWords("0")).toBe("Zero Rupees Only");
    expect(amountToWords("1")).toBe("One Rupee Only");
    expect(amountToWords("100.50")).toBe("One Hundred Rupees and Fifty Paise Only");
    expect(amountToWords("12345678.90")).toBe(
      "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Rupees and Ninety Paise Only",
    );
    expect(amountToWords("100000")).toBe("One Lakh Rupees Only");
    expect(amountToWords("0.05")).toBe("Five Paise Only");
  });

  it("supports upper and sentence case and omits Only when toggled", () => {
    expect(amountToWords("100", { caseStyle: "upper", includeOnly: false })).toBe("ONE HUNDRED RUPEES");
    expect(amountToWords("100.25", { caseStyle: "sentence", includeOnly: true })).toBe(
      "One hundred rupees and twenty five paise only",
    );
  });
});

describe("T1 GST calculator", () => {
  it("matches all spec examples", () => {
    const r1 = calculateGst({ amountRupees: 1000, ratePercent: 18, mode: "add", supplyType: "intra" });
    expect(r1.gstTotal).toBe(180);
    expect(r1.totalAmount).toBe(1180);
    expect(r1.cgst).toBe(90);
    expect(r1.sgst).toBe(90);

    const r2 = calculateGst({ amountRupees: 1180, ratePercent: 18, mode: "remove", supplyType: "intra" });
    expect(r2.taxableValue).toBe(1000);
    expect(r2.gstTotal).toBe(180);

    const r3 = calculateGst({ amountRupees: 999.99, ratePercent: 5, mode: "add", supplyType: "inter" });
    expect(r3.gstTotal).toBe(50);
    expect(r3.igst).toBe(50);
    expect(r3.totalAmount).toBe(1049.99);

    const r4 = calculateGst({ amountRupees: 100, ratePercent: 3, mode: "remove", supplyType: "intra" });
    expect(r4.taxableValue).toBe(97.09);
    expect(r4.gstTotal).toBe(2.91);
    expect(r4.splitRounded).toBe(true);
    expect(r4.cgst).toBe(1.46);
    expect(r4.sgst).toBe(1.45);
  });
});

import { calculateEmi, calculateFd, calculateSip } from "./finance";
import { calculateCtc, calculateHra } from "./salary";
import { calculateCapitalGains } from "./capitalGains";

describe("finance calculators", () => {
  it("EMI matches the standard formula and clears the balance", () => {
    const r = calculateEmi(1000000, 8.5, 240);
    expect(r.emi).toBeCloseTo(8678.23, 1);
    expect(r.rows.at(-1)?.balance).toBe(0);
    expect(calculateEmi(120000, 0, 12).emi).toBe(10000);
  });
  it("SIP grows with the step-up and FD compounds quarterly", () => {
    const flat = calculateSip(10000, 12, 10);
    expect(flat.invested).toBe(1200000);
    expect(flat.maturity).toBeGreaterThan(2200000);
    expect(calculateSip(10000, 12, 10, 10).invested).toBeGreaterThan(
      flat.invested,
    );
    expect(calculateFd(100000, 7, 12, 4).maturity).toBeCloseTo(107185.9, 0);
  });
});

describe("salary calculators", () => {
  it("HRA exemption is the least of the three limits", () => {
    const r = calculateHra({
      basicDaMonthly: 50000,
      hraReceivedMonthly: 25000,
      rentPaidMonthly: 20000,
      metro: true,
    });
    expect(r.exempt).toBe(180000); // rent 240000 - 10% of 600000
    expect(r.taxable).toBe(120000);
  });
  it("CTC splits into take-home before tax", () => {
    const r = calculateCtc({
      annualCtc: 1200000,
      basicPercentOfCtc: 40,
      hraPercentOfBasic: 50,
      pfOnCeiling: true,
      professionalTaxYearly: 0,
    });
    expect(r.basic).toBe(480000);
    expect(r.employerPf).toBe(36000); // 12% of the Rs 25,000 wage ceiling
    expect(r.inHandYearly).toBe(1200000 - 36000 - 36000);
    expect(r.overCtc).toBe(false);
  });
});

describe("capital gains", () => {
  it("equity long-term gain uses the exemption and 12.5%", () => {
    const r = calculateCapitalGains({
      assetType: "equity",
      purchasePrice: 500000,
      salePrice: 800000,
      expenses: 0,
      holdingMonths: 18,
      slabRatePercent: 30,
    });
    expect(r.term).toBe("long");
    expect(r.taxableGain).toBe(175000);
    expect(r.tax).toBe(21875);
  });
  it("a loss pays no tax", () => {
    const r = calculateCapitalGains({
      assetType: "other",
      purchasePrice: 900000,
      salePrice: 700000,
      expenses: 0,
      holdingMonths: 6,
      slabRatePercent: 30,
    });
    expect(r.totalTax).toBe(0);
  });
});
