import { describe, expect, it } from "vitest";
import { defaultComplianceDates, defaultComplianceRules, defaultTaxConfig as cfg } from "@/data/taxConfig";
import { calculateCapitalGains } from "./capitalGains";
import { getComplianceForMonth } from "./dates";
import { calculateCompaniesActSchedule, calculateItDepreciationSchedule } from "./depreciation";
import { computeGstinCheckChar, validateGstin } from "./gstin";
import { validateIfsc } from "./ifsc";
import { calculateIncomeTax } from "./incomeTax";
import { calculateGstInterest, calculateTdsInterestAndFee } from "./interest";
import { calculateTds, searchTdsSections, tdsLimitLabel } from "./tds";
import { amountToWords } from "./words";

const section = (code: string) => cfg.tdsSections.find((s) => s.code === code)!;
const tds = (code: string, paymentAmount: number, alreadyPaidThisYear = 0, payeeType: "individualHuf" | "company" | "noPan" = "individualHuf") =>
  calculateTds({ section: section(code), payeeType, paymentAmount, alreadyPaidThisYear });

describe("TDS sections and limits", () => {
  it("taxes only the part above ₹50 lakh for goods (194Q)", () => {
    expect(tds("194Q", 6000000).tdsAmount).toBe(1000);
    expect(tds("194Q", 400000, 4800000).tdsAmount).toBe(200);
    expect(tds("194Q", 400000, 6000000).tdsAmount).toBe(400);
    expect(tds("194Q", 6000000, 0, "noPan").tdsAmount).toBe(50000);
    expect(tds("194Q", 5000000).tdsAmount).toBe(0);
  });
  it("starts property TDS at exactly ₹50 lakh, on the whole price", () => {
    expect(tds("194IA", 5000000).tdsAmount).toBe(50000);
    expect(tds("194IA", 4999999).tdsAmount).toBe(0);
  });
  it("uses the partner, bank-interest and rent limits", () => {
    expect(tds("194T", 25000).tdsAmount).toBe(2500);
    expect(tds("194T", 20000).tdsAmount).toBe(0);
    expect(tds("194A-BANK", 50001).tdsAmount).toBe(5000.1);
    expect(tds("194A-SENIOR", 90000).tdsAmount).toBe(0);
    expect(tds("194I-LAND", 50000).tdsAmount).toBe(0);
    expect(tds("194I-LAND", 60000).tdsAmount).toBe(6000);
    expect(tds("194IB", 60000).tdsAmount).toBe(1200);
  });
  it("describes limits and finds the common payments", () => {
    expect(tdsLimitLabel(section("194I-LAND"))).toBe("₹50,000 a month");
    expect(tdsLimitLabel(section("194IA"))).toBe("₹50,00,000 or more");
    for (const q of ["rent", "partner", "property", "goods", "dividend", "194T", "salary"]) {
      expect(searchTdsSections(cfg.tdsSections, q).length).toBeGreaterThan(0);
    }
    expect(new Set(cfg.tdsSections.map((s) => s.code)).size).toBe(cfg.tdsSections.length);
  });
});

describe("Interest", () => {
  const p = { tdsAmount: 10000 };
  it("charges 18% on wrong ITC that was used", () => {
    expect(calculateGstInterest(cfg.interestFeeRules, { principal: 100000, dueDate: "2026-04-01", paidDate: "2027-04-01", kind: "wrongItc" }).interest).toBe(18000);
  });
  it("counts late deduction by calendar months, as TRACES does", () => {
    const months = (deductionDueDate: string, actualDeductionDate: string) =>
      calculateTdsInterestAndFee(cfg.interestFeeRules, { ...p, deductionDueDate, actualDeductionDate }).lateMonthsDeduction;
    expect(months("2026-04-30", "2026-05-02")).toBe(2);
    expect(months("2026-04-05", "2026-04-20")).toBe(1);
    expect(months("2026-04-05", "2026-04-05")).toBe(0);
    expect(months("2026-12-31", "2027-01-01")).toBe(2);
  });
});

describe("Income tax", () => {
  const tax = (grossSalary: number, fy = "2026-27") =>
    calculateIncomeTax({ yearConfig: cfg.incomeTaxYears.find((y) => y.fy === fy)!, ageBracket: "below60", grossSalary, otherIncome: 0 });
  it("rounds taxable income and tax to ₹10", () => {
    const r = tax(1500007);
    expect(r.newRegime.taxableIncome).toBe(1425010);
    // 60,000 + 15% of 2,25,010 = 93,751.50; with 4% cess 97,501.56
    expect(r.newRegime.totalTax).toBe(97500);
    expect(r.oldRegime.totalTax % 10).toBe(0);
  });
  it("gives marginal relief just above ₹12 lakh and a 25% surcharge cap", () => {
    // Taxable 12,10,000: tax 61,500 limited to 10,000, plus cess
    expect(tax(1285000).newRegime.totalTax).toBe(10400);
    const big = tax(60075000).newRegime;
    expect(big.surcharge).toBeCloseTo(big.taxAfterRebate * 0.25, 1);
  });
});

describe("Compliance calendar", () => {
  const month = (y: number, m: number) => getComplianceForMonth(defaultComplianceDates, defaultComplianceRules, y, m);
  const due = (y: number, m: number, id: string) => month(y, m).filter((e) => e.id.startsWith(id)).map((e) => e.extendedTo || e.dueDate);
  it("shows an extended date only in its new month", () => {
    expect(due(2026, 10, "itr-audit")).toEqual([]);
    expect(due(2026, 11, "itr-audit")).toEqual(["2026-11-21"]);
    expect(due(2026, 12, "roc-aoc4")).toEqual(["2026-12-31"]);
    expect(due(2027, 1, "roc-mgt7")).toEqual(["2027-01-31"]);
    expect(due(2027, 10, "itr-audit")).toEqual(["2027-10-31"]);
  });
  it("separates the July and August return dates", () => {
    expect(due(2026, 7, "itr-non-audit")).toEqual(["2026-07-31"]);
    expect(due(2026, 8, "itr-business")).toEqual(["2026-08-31"]);
  });
  it("lists QRMP and composition dates in the right months", () => {
    expect(due(2027, 1, "pmt-06")).toEqual([]);
    expect(due(2027, 1, "iff")).toEqual([]);
    expect(due(2027, 1, "cmp-08")).toEqual(["2027-01-18"]);
    expect(due(2027, 1, "gstr-3b-qrmp")).toEqual(["2027-01-22", "2027-01-24"]);
    expect(due(2027, 2, "pmt-06")).toEqual(["2027-02-25"]);
    expect(due(2027, 2, "iff")).toEqual(["2027-02-13"]);
    expect(due(2027, 2, "cmp-08")).toEqual([]);
  });
  it("continues after March 2027 with unique ids", () => {
    expect(due(2027, 5, "tds-q4")).toEqual(["2027-05-31"]);
    const all: string[] = [];
    for (let i = 3; i < 39; i++) {
      const entries = month(2026 + Math.floor(i / 12), (i % 12) + 1);
      expect(entries.length).toBeGreaterThan(5);
      all.push(...entries.map((e) => e.id));
    }
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("Amount in words", () => {
  it("writes 100 crore the usual way, or with Arab", () => {
    expect(amountToWords("1000000000")).toBe("One Hundred Crore Rupees Only");
    expect(amountToWords("1000000000", { largeUnits: "arab" })).toBe("One Arab Rupees Only");
    expect(amountToWords("1234567890123")).toBe(
      "One Lakh Twenty Three Thousand Four Hundred Fifty Six Crore Seventy Eight Lakh Ninety Thousand One Hundred Twenty Three Rupees Only",
    );
    expect(amountToWords("999999999999999")).toMatch(/^Nine Crore Ninety Nine Lakh .* Crore Ninety Nine Lakh .* Nine Rupees Only$/);
  });
  it("uses Paisa for one", () => {
    expect(amountToWords("1.01")).toBe("One Rupee and One Paisa Only");
  });
});

describe("Validators", () => {
  const withCheck = (first14: string) => first14 + computeGstinCheckChar(first14);
  it("accepts GST TDS and TCS registrations", () => {
    expect(validateGstin(withCheck("27AAPFU0939F1C"), cfg.gstStates).valid).toBe(true);
    const tan = validateGstin(withCheck("07DELB01234E1D"), cfg.gstStates);
    expect(tan.valid).toBe(true);
    expect(tan.entityType).toContain("TAN");
    expect(validateGstin(withCheck("07DELB01234E1Z"), cfg.gstStates).valid).toBe(false);
  });
  it("explains the old state codes", () => {
    expect(validateGstin(withCheck("28AAPFU0939F1Z"), cfg.gstStates).reason).toContain("37");
  });
  it("knows IDBI and Jio, and warns about merged banks", () => {
    expect(validateIfsc("IBKL0000001").bankName).toBe("IDBI Bank");
    expect(validateIfsc("JIOP0000001").bankName).toBe("Jio Payments Bank");
    expect(validateIfsc("SYNB0001234").hints.join()).toContain("Canara Bank");
    expect(validateIfsc("SBIN0001234").hints).toEqual([]);
  });
});

describe("Depreciation", () => {
  it("applies the 180-day line on 3 and 4 October", () => {
    const dep = (putToUseDate: string) =>
      calculateItDepreciationSchedule({ openingWdv: 0, ratePercent: 40, fyStartYear: 2026, additions: [{ amount: 100000, putToUseDate }], deletions: 0, years: 1 })[0].depreciation;
    expect(dep("2026-10-03")).toBe(40000);
    expect(dep("2026-10-04")).toBe(20000);
  });
  it("spreads a mid-year asset over life + 1 years and ends at the residual value", () => {
    const rows = calculateCompaniesActSchedule({ cost: 100000, residualPercent: 5, usefulLifeYears: 3, purchaseDate: "2026-10-01", method: "SLM" });
    expect(rows).toHaveLength(4);
    expect(rows[0].depreciation).toBeCloseTo((95000 / 3) * (182 / 365), 2);
    expect(rows[0].daysInPeriod + rows[3].daysInPeriod).toBe(365);
    expect(rows[3].closingNbv).toBe(5000);
  });
});

describe("Capital gains", () => {
  const cg = (o: object) => calculateCapitalGains({ assetType: "equity", purchasePrice: 500000, salePrice: 800000, expenses: 0, holdingMonths: 18, slabRatePercent: 30, ...o });
  it("matches worked examples", () => {
    expect(cg({}).totalTax).toBe(22750);
    expect(cg({ holdingMonths: 12 }).totalTax).toBe(62400);
    expect(cg({ assetType: "other", holdingMonths: 24 }).totalTax).toBe(93600);
    expect(cg({ assetType: "other", holdingMonths: 25 }).totalTax).toBe(39000);
    expect(cg({ salePrice: 400000 }).totalTax).toBe(0);
  });
});
