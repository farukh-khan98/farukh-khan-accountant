import { describe, expect, it } from "vitest";
import { defaultTaxConfig } from "@/data/taxConfig";
import { validateGstin, validatePan } from "./gstin";
import { validateIfsc } from "./ifsc";
import { calculateTds, searchTdsSections } from "./tds";
import { calculateIncomeTax, calculateHraExemption } from "./incomeTax";
import { calculateGstInterest, calculateGstLateFee, calculateTdsInterestAndFee, countLateDays, countLateMonths } from "./interest";

describe("T6 Validators", () => {
  it("validates sample GSTIN 27AAPFU0939F1ZV and rejects broken checksum", () => {
    const ok = validateGstin("27aapfu0939f1zv", defaultTaxConfig.gstStates);
    expect(ok.valid).toBe(true);
    expect(ok.stateCode).toBe("27");
    expect(ok.stateName).toBe("Maharashtra");
    expect(ok.embeddedPan).toBe("AAPFU0939F");

    const badChecksum = validateGstin("27AAPFU0939F1ZA", defaultTaxConfig.gstStates);
    expect(badChecksum.valid).toBe(false);
    expect(badChecksum.expectedChecksum).toBe("V");

    const badState = validateGstin("88AAPFU0939F1ZV", defaultTaxConfig.gstStates);
    expect(badState.valid).toBe(false);
  });

  it("validates PAN and IFSC formats", () => {
    const pan = validatePan("AAPFU0939F");
    expect(pan.valid).toBe(true);
    expect(pan.holderCode).toBe("F");

    const badPan = validatePan("AA0FU0939F");
    expect(badPan.valid).toBe(false);
    expect(badPan.hints.length).toBeGreaterThan(0);

    const ifsc = validateIfsc("SBIN0001234");
    expect(ifsc.valid).toBe(true);
    expect(ifsc.bankName).toBe("State Bank of India");
  });
});

describe("T2 TDS calculator", () => {
  const sec194J = defaultTaxConfig.tdsSections.find((s) => s.code === "194J-PROF")!;

  it("returns zero below threshold and applies catch-up on crossing aggregate", () => {
    const below = calculateTds({ section: sec194J, payeeType: "individualHuf", paymentAmount: 30000, alreadyPaidThisYear: 10000 });
    expect(below.thresholdCrossed).toBe(false);
    expect(below.tdsAmount).toBe(0);

    const crossing = calculateTds({ section: sec194J, payeeType: "individualHuf", paymentAmount: 25000, alreadyPaidThisYear: 35000 });
    expect(crossing.thresholdCrossed).toBe(true);
    expect(crossing.catchUpApplied).toBe(true);
    expect(crossing.tdsAmount).toBe(6000); // 10% of 60,000 aggregate
    expect(crossing.netPayable).toBe(19000);

    const noPan = calculateTds({ section: sec194J, payeeType: "noPan", paymentAmount: 60000 });
    expect(noPan.rateUsed).toBe(20);
    expect(noPan.tdsAmount).toBe(12000);

    expect(searchTdsSections(defaultTaxConfig.tdsSections, "lawyer").length).toBeGreaterThan(0);
  });
});

describe("T3 Income Tax calculator", () => {
  const fy = defaultTaxConfig.incomeTaxYears[0];

  it("handles zero/negative taxable income, HRA exemption, and rebate edge", () => {
    const resZero = calculateIncomeTax({
      yearConfig: fy,
      ageBracket: "below60",
      grossSalary: 40000,
      otherIncome: 0,
    });
    expect(resZero.newRegime.taxableIncome).toBe(0);
    expect(resZero.newRegime.totalTax).toBe(0);

    const hra = calculateHraExemption({ basicSalary: 600000, hraReceived: 240000, rentPaid: 180000, isMetro: false }, 50, 40);
    // min(240000, 180000 - 60000 = 120000, 40% of 600000 = 240000) = 120000
    expect(hra).toBe(120000);

    const atRebate = calculateIncomeTax({
      yearConfig: fy,
      ageBracket: "below60",
      grossSalary: 1275000, // taxable = 12,00,000 under new regime
      otherIncome: 0,
    });
    expect(atRebate.newRegime.taxableIncome).toBe(1200000);
    expect(atRebate.newRegime.totalTax).toBe(0);
  });
});

describe("T7 Interest and late-fee calculator", () => {
  it("counts days across month/year/leap-year boundaries and handles zero/negative delay", () => {
    expect(countLateDays("2024-02-28", "2024-03-01")).toBe(2); // 2024 leap year has Feb 29
    expect(countLateDays("2025-02-28", "2025-03-01")).toBe(1);
    expect(countLateDays("2026-04-20", "2026-04-20")).toBe(0);
    expect(countLateDays("2026-04-20", "2026-04-18")).toBe(0);
    expect(countLateMonths("2026-04-07", "2026-05-08", true)).toBe(2);
  });

  it("computes GST late fee, GST interest, and TDS 234E cap", () => {
    const fee = calculateGstLateFee(defaultTaxConfig.interestFeeRules, {
      returnType: "GSTR-3B",
      dueDate: "2026-04-20",
      filingDate: "2026-05-05",
      isNil: false,
      turnoverBandId: "upto1.5cr",
    });
    expect(fee.lateDays).toBe(15);
    expect(fee.totalLateFee).toBe(750);

    const interest = calculateGstInterest(defaultTaxConfig.interestFeeRules, {
      principal: 100000,
      dueDate: "2026-04-20",
      paidDate: "2026-05-05",
      kind: "latePayment",
    });
    expect(interest.interest).toBe(739.73);

    const tds = calculateTdsInterestAndFee(defaultTaxConfig.interestFeeRules, {
      tdsAmount: 1000,
      returnDueDate: "2026-07-31",
      actualReturnFilingDate: "2026-08-20",
    });
    // 20 days * 200 = 4000, capped at TDS amount 1000
    expect(tds.lateReturnFee234E).toBe(1000);
  });
});
