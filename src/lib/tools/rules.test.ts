import { describe, expect, it } from "vitest";
import { defaultTaxConfig } from "@/data/taxConfig";
import { calculateEmi } from "./finance";
import { validatePan } from "./gstin";
import { calculateIncomeTax } from "./incomeTax";
import { calculateTdsInterestAndFee, countCalendarMonthsTouched } from "./interest";
import { dateError, fyDateError, limitError } from "./limits";
import { calculateTds, isSlabBasedSection } from "./tds";
import { fyName, fyStartYearOf, gstExampleDates, tdsExampleDates, todayInIndia } from "./today";
import { amountToWords, parseAmountToPaiseBigInt } from "./words";

const contractor = defaultTaxConfig.tdsSections.find((s) => s.code === "194C-IND")!;
const tds = (paymentAmount: number, alreadyPaidThisYear = 0, alreadyDeductedThisYear = 0, payeeType: "individualHuf" | "company" | "noPan" = "individualHuf") =>
  calculateTds({ section: contractor, payeeType, paymentAmount, alreadyPaidThisYear, alreadyDeductedThisYear });

describe("194C contractor limits", () => {
  it.each([
    [30000, 0],
    [30001, 300.01],
    [35000, 350],
    [60000, 600],
    [100000, 1000],
    [100001, 1000.01],
  ])("one payment of %d gives TDS %d", (amount, expected) => {
    expect(tds(amount).tdsAmount).toBe(expected);
  });

  it("taxes only the large payment while the yearly total is within the limit", () => {
    const r = tds(40000, 20000);
    expect(r.singlePaymentCrossed).toBe(true);
    expect(r.taxableBaseForTds).toBe(40000);
    expect(r.tdsAmount).toBe(400);
  });

  it("applies the yearly limit to small payments, at exactly 1,00,000 and one rupee above", () => {
    expect(tds(25000, 75000).tdsAmount).toBe(0);
    expect(tds(25001, 75000).tdsAmount).toBe(1000.01);
  });

  it("does not charge TDS twice when the yearly limit is crossed later", () => {
    const r = tds(60000, 50000, 500);
    expect(r.catchUpApplied).toBe(true);
    expect(r.tdsAdjusted).toBe(500);
    expect(r.tdsAmount).toBe(600);
    expect(tds(60000, 50000, 99999).tdsAmount).toBe(0);
  });

  it("taxes only the payment once earlier payments are already above the yearly limit", () => {
    expect(tds(10000, 150000).tdsAmount).toBe(100);
  });

  it("uses the company and no-PAN rates for a single large payment", () => {
    expect(tds(35000, 0, 0, "company").tdsAmount).toBe(700);
    expect(tds(35000, 0, 0, "noPan").tdsAmount).toBe(7000);
  });

  it("marks only salary as slab based", () => {
    expect(defaultTaxConfig.tdsSections.filter(isSlabBasedSection).map((s) => s.code)).toEqual(["192"]);
  });
});

describe("80CCD(2) employer NPS limit", () => {
  const run = (employerNps80CCD2: number, basicPlusDa: number | undefined, grossSalary = 2000000) =>
    calculateIncomeTax({ yearConfig: defaultTaxConfig.incomeTaxYears[1], ageBracket: "below60", grossSalary, otherIncome: 0, employerNps80CCD2, basicPlusDa });

  it("limits it to 14% of Basic + DA in the new regime and 10% in the old", () => {
    const r = run(900000, 1000000);
    expect(r.employerNpsAllowed).toEqual({ new: 140000, old: 100000 });
    expect(r.newRegime.taxableIncome).toBe(2000000 - 75000 - 140000);
    expect(r.oldRegime.taxableIncome).toBe(2000000 - 50000 - 100000);
    expect(r.newRegime.totalTax).toBeGreaterThan(0);
  });

  it("allows an amount at or under the limit in full", () => {
    expect(run(140000, 1000000).employerNpsAllowed.new).toBe(140000);
    expect(run(140001, 1000000).employerNpsAllowed.new).toBe(140000);
    expect(run(50000, 1000000).employerNpsAllowed).toEqual({ new: 50000, old: 50000 });
  });

  it("allows nothing without Basic + DA and never counts Basic above the gross salary", () => {
    expect(run(50000, undefined).employerNpsAllowed).toEqual({ new: 0, old: 0 });
    expect(run(900000, 9000000, 1000000).employerNpsAllowed.new).toBe(140000);
  });
});

describe("GST rates", () => {
  it("offers 40% as current and keeps 12% and 28% only as old rates", () => {
    expect(defaultTaxConfig.gstRates.filter((g) => !g.historical).map((g) => g.rate)).toEqual([0, 0.25, 3, 5, 18, 40]);
    expect(defaultTaxConfig.gstRates.filter((g) => g.historical).map((g) => g.rate)).toEqual([12, 28]);
  });
});

describe("TDS late deposit interest", () => {
  const run = (actualDeductionDate: string, depositDueDate: string, actualDepositDate: string) =>
    calculateTdsInterestAndFee(defaultTaxConfig.interestFeeRules, { tdsAmount: 15000, actualDeductionDate, depositDueDate, actualDepositDate });

  it("counts calendar months from the deduction date", () => {
    expect(countCalendarMonthsTouched("2026-04-30", "2026-06-10")).toBe(3);
    expect(countCalendarMonthsTouched("2026-12-31", "2027-01-01")).toBe(2);
    expect(countCalendarMonthsTouched("2026-06-10", "2026-04-30")).toBe(0);
    const r = run("2026-04-30", "2026-05-07", "2026-06-10");
    expect(r.lateMonthsDeposit).toBe(3);
    expect(r.interestLateDeposit).toBe(675);
  });

  it("charges nothing on the due date and two months one day later", () => {
    expect(run("2026-04-30", "2026-05-07", "2026-05-07").interestLateDeposit).toBe(0);
    expect(run("2026-04-30", "2026-05-07", "2026-05-08").interestLateDeposit).toBe(450);
  });
});

describe("Input checks", () => {
  it("rejects a PAN whose 4th letter is not a holder type", () => {
    const r = validatePan("ABCXE1234F");
    expect(r.valid).toBe(false);
    expect(r.reason).toContain('"X"');
    expect(validatePan("ABCPE1234F").valid).toBe(true);
  });

  it("reads amounts that start or end with a decimal point and flags negatives", () => {
    expect(amountToWords(".05")).toBe("Five Paise Only");
    expect(amountToWords("5.")).toBe("Five Rupees Only");
    expect(parseAmountToPaiseBigInt("-500")?.negative).toBe(true);
    for (const bad of [".", "-", "-.", "1.2.3", "abc", ""]) expect(parseAmountToPaiseBigInt(bad)).toBeNull();
  });

  it("checks number limits", () => {
    const rate = { min: 0, max: 100 };
    expect(limitError(0, rate)).toBeUndefined();
    expect(limitError(100, rate)).toBeUndefined();
    expect(limitError(500, rate)).toBe("Enter a number from 0 to 100.");
    expect(limitError(-18, rate)).toBe("Enter a number from 0 to 100.");
    expect(limitError(2.5, { min: 1, max: 50, integer: true })).toBe("Enter a whole number.");
  });

  it("checks dates and financial years", () => {
    expect(dateError("")).toBeDefined();
    expect(dateError("2026-02-30")).toBeDefined();
    expect(fyDateError("2025-04-01", 2025)).toBeUndefined();
    expect(fyDateError("2026-03-31", 2025)).toBeUndefined();
    expect(fyDateError("2025-03-31", 2025)).toBeDefined();
    expect(fyDateError("2027-06-01", 2025)).toContain("FY 2025-26");
  });

  it("rounds a part-month EMI tenure instead of cutting it", () => {
    expect(calculateEmi(100000, 10, 2.3 * 12).rows).toHaveLength(28);
  });
});

describe("Starting dates", () => {
  it("uses the date in India and the April to March year", () => {
    expect(todayInIndia(new Date("2026-03-31T20:00:00Z"))).toBe("2026-04-01");
    expect(fyStartYearOf("2026-03-31")).toBe(2025);
    expect(fyStartYearOf("2026-04-01")).toBe(2026);
    expect(fyName(2099)).toBe("2099-00");
  });

  it("gives valid example dates in every month of the year", () => {
    expect(gstExampleDates("2027-01-10")).toEqual({ due: "2026-12-20", actual: "2027-01-05" });
    expect(tdsExampleDates("2026-12-24")).toEqual({
      deduction: "2026-09-30",
      depositDue: "2026-10-07",
      depositActual: "2026-11-10",
      returnDue: "2026-10-31",
      returnActual: "2026-11-12",
    });
    expect(tdsExampleDates("2026-06-15").depositDue).toBe("2026-04-30"); // March deductions
    for (let m = 1; m <= 12; m++) {
      const d = tdsExampleDates(`2026-${String(m).padStart(2, "0")}-28`);
      for (const v of Object.values(d)) expect(dateError(v)).toBeUndefined();
      expect(d.depositActual > d.depositDue && d.depositDue > d.deduction && d.returnActual > d.returnDue).toBe(true);
    }
  });
});
