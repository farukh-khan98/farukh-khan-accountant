import { describe, expect, it } from "vitest";
import { defaultComplianceDates, defaultComplianceRules } from "@/data/taxConfig";
import { buildIcsContent, getComplianceForMonth } from "./dates";
import { calculateCompaniesActSchedule, calculateItDepreciationSchedule } from "./depreciation";
import { calculateInvoice } from "./invoice";
import {
  buildZipArchive,
  fixDatesAndNumbersInTable,
  mergeTables,
  removeDuplicatesFromTable,
  splitTableByColumn,
  trimAndCleanTextInTable,
} from "./excel";
import { cleanBankStatement, DEFAULT_CATEGORY_RULES, detectBankColumns, detectBankHeaderRow, parseBankNarration } from "./bank";
import { buildTallyXml, parseTallyVouchers } from "./tally";
import { mapRowsToReconInvoices, parseGstr2bJson } from "./recon/normalise";
import { reconcileInvoices } from "./recon/match";

describe("T4 Compliance calendar & ICS", () => {
  it("generates monthly & quarterly dates and valid CRLF ICS output", () => {
    const june = getComplianceForMonth(defaultComplianceDates, defaultComplianceRules, 2026, 6);
    expect(june.some((d) => d.form === "GSTR-3B")).toBe(true);
    expect(june.some((d) => d.dueDate === "2026-06-15")).toBe(true);

    const ics = buildIcsContent([
      {
        id: "test-1",
        title: "GSTR-3B, Monthly",
        form: "GSTR-3B",
        category: "GST",
        appliesTo: "Monthly filers",
        dueDate: "2026-06-20",
        period: "May 2026",
        notes: "Pay and file",
        source: "https://www.gst.gov.in/",
      },
    ]);
    expect(ics.includes("\r\n")).toBe(true);
    expect(ics).toContain("UID:test-1-20260620@farukhkhan.com");
    expect(ics).toContain("DTSTAMP:");
    expect(ics).toContain("GSTR-3B\\, Monthly");
    expect(ics).toContain("TRIGGER:-P2D");
  });
});

describe("T14 Depreciation", () => {
  it("applies half-rate rule once and never goes negative; SLM sums to cost minus residual", () => {
    const itRows = calculateItDepreciationSchedule({
      openingWdv: 100000,
      ratePercent: 40,
      fyStartYear: 2025,
      additions: [{ amount: 50000, putToUseDate: "2025-11-15" }],
      deletions: 0,
      years: 2,
    });
    expect(itRows[0].depreciation).toBe(50000); // 40% of 1L + 20% of 50k
    expect(itRows[0].closingWdv).toBe(100000);
    expect(itRows[1].depreciation).toBe(40000);

    const slmRows = calculateCompaniesActSchedule({
      cost: 100000,
      residualPercent: 5,
      usefulLifeYears: 5,
      purchaseDate: "2025-04-01",
      method: "SLM",
    });
    const totalDep = slmRows.reduce((s, r) => s + r.depreciation, 0);
    expect(totalDep).toBe(95000);
    expect(slmRows[slmRows.length - 1].closingNbv).toBe(5000);
  });
});

describe("T13 Invoice generator", () => {
  it("splits CGST+SGST for intra-state, IGST for inter-state, and renders words", () => {
    const intra = calculateInvoice({
      sellerStateCode: "06",
      placeOfSupplyCode: "06",
      lines: [{ id: "1", description: "Consulting", hsnSac: "9983", quantity: 1, unit: "Nos", rate: 1000, discountPercent: 0, gstRatePercent: 18 }],
      enableRoundOff: true,
    });
    expect(intra.isIntraState).toBe(true);
    expect(intra.totalCgst).toBe(90);
    expect(intra.totalSgst).toBe(90);
    expect(intra.totalIgst).toBe(0);
    expect(intra.grandTotal).toBe(1180);
    expect(intra.amountInWords).toBe("One Thousand One Hundred Eighty Rupees Only");

    const inter = calculateInvoice({
      sellerStateCode: "06",
      placeOfSupplyCode: "07",
      lines: [{ id: "1", description: "Consulting", hsnSac: "9983", quantity: 1, unit: "Nos", rate: 1000, discountPercent: 0, gstRatePercent: 18 }],
    });
    expect(inter.isIntraState).toBe(false);
    expect(inter.totalIgst).toBe(180);
  });
});

describe("T11 Excel toolkit, T10 Bank cleaner, T9 Tally XML, T8 Recon", () => {
  it("performs T11 merge, split, dedup, date/number fix, text clean and ZIP creation", () => {
    const merged = mergeTables(
      [
        { name: "a.xlsx", headers: ["Name", "Amt"], rows: [["A", 10]] },
        { name: "b.csv", headers: ["Amt", "Name"], rows: [[20, "B"]] },
      ],
      { includeSourceColumn: true },
    );
    expect(merged.rows).toEqual([
      ["a.xlsx", "A", 10],
      ["b.csv", "B", 20],
    ]);

    const splits = splitTableByColumn(["Branch", "Val"], [["Hisar", 1], ["Delhi", 2], ["Hisar", 3]], 0);
    expect(splits.length).toBe(2);

    const dedup = removeDuplicatesFromTable(["ID"], [["1"], ["1"], ["2"]], [0], { keep: "first" });
    expect(dedup.removedCount).toBe(1);

    const fixed = fixDatesAndNumbersInTable(["Date", "Amt"], [["15/04/2026", "₹1,25,000.50"]], [0], [1]);
    expect(fixed.datesFixed).toBe(1);
    expect(fixed.numbersFixed).toBe(1);
    expect(fixed.rows[0][1]).toBe(125000.5);

    const cleaned = trimAndCleanTextInTable(["Party"], [["  abc   traders  "]], [0], { caseMode: "title" });
    expect(cleaned.rows[0][0]).toBe("Abc Traders");

    const zip = buildZipArchive([{ name: "test.txt", data: new TextEncoder().encode("hello") }]);
    expect(zip[0]).toBe(0x50); // 'P'
    expect(zip[1]).toBe(0x4b); // 'K'
  });

  it("cleans bank statements across layouts and parses UPI narrations", () => {
    const grid = [
      ["Statement of Account"],
      ["Date", "Narration", "Debit", "Credit", "Balance"],
      ["01/04/2026", "UPI/412345678901/DR/SWIGGY/swiggy@axis", "500.00", "", "9500.00"],
      ["02/04/2026", "NEFT/HDFC1234/ACME CORP", "", "2000.00", "11500.00"],
    ];
    const hIdx = detectBankHeaderRow(grid);
    expect(hIdx).toBe(1);
    const map = detectBankColumns(grid[hIdx]);
    const res = cleanBankStatement({ rows: grid.slice(2), mapping: map, rules: DEFAULT_CATEGORY_RULES });
    expect(res.rows.length).toBe(2);
    expect(res.rows[0].mode).toBe("UPI");
    expect(res.rows[0].ledger).toBe("Staff Welfare");
    expect(res.balanceMismatchCount).toBe(0);
    expect(parseBankNarration("UPI/98765432/CR/RAZORPAY/pay").counterparty).toBe("RAZORPAY");
  });

  it("builds balanced, escaped Tally XML", () => {
    const parsed = parseTallyVouchers({
      rows: [
        ["15/04/2026", "Purchase", "PUR-1", "Purchase & Co", 1000, 0, "Goods & Services"],
        ["15/04/2026", "Purchase", "PUR-1", "Vendor <A>", 0, 1000, "Goods & Services"],
      ],
      mapping: {
        dateCol: 0,
        voucherTypeCol: 1,
        voucherNumberCol: 2,
        ledgerCol: 3,
        debitCol: 4,
        creditCol: 5,
        amountCol: null,
        narrationCol: 6,
      },
      defaultVoucherType: "Purchase",
    });
    expect(parsed.issues.length).toBe(0);
    const xml = buildTallyXml({ companyName: "Farukh & Sons", vouchers: parsed.vouchers });
    expect(xml).toContain("<SVCURRENTCOMPANY>Farukh &amp; Sons</SVCURRENTCOMPANY>");
    expect(xml).toContain("<DATE>20260415</DATE>");
    expect(xml).toContain("<AMOUNT>-1000.00</AMOUNT>");
    expect(xml).toContain("<AMOUNT>1000.00</AMOUNT>");
  });

  it("reconciles GSTR-2B vs purchase register across exact, loose, fuzzy, mismatch, and leftover cases", () => {
    const portalJson = JSON.stringify({
      data: {
        docdata: {
          b2b: [
            {
              ctin: "27AAPFU0939F1ZV",
              trdnm: "Alpha Pvt Ltd",
              inv: [
                { inum: "INV/001", dt: "10-04-2026", txval: 1000, igst: 180, cgst: 0, sgst: 0, cess: 0 },
                { inum: "INV-002", dt: "11-04-2026", txval: 2000, igst: 360, cgst: 0, sgst: 0, cess: 0 },
                { inum: "INV-003", dt: "12-04-2026", txval: 3000, igst: 540, cgst: 0, sgst: 0, cess: 0 },
                { inum: "INV-2B-ONLY", dt: "14-04-2026", txval: 500, igst: 90, cgst: 0, sgst: 0, cess: 0 },
              ],
            },
          ],
        },
      },
    });
    const portal = parseGstr2bJson(portalJson).invoices;
    const books = mapRowsToReconInvoices(
      [
        ["27AAPFU0939F1ZV", "Alpha", "INV/001", "10/04/2026", 1000, 180, 0, 0], // exact
        ["27AAPFU0939F1ZV", "Alpha", "INV002", "11/04/2026", 2000, 360.5, 0, 0], // loose within ₹1
        ["27AAPFU0939F1ZV", "Alpha", "INV-003", "12/04/2026", 3000, 600, 0, 0], // mismatch
        ["27AAPFU0939F1ZV", "Alpha", "INV-BOOKS-ONLY", "15/04/2026", 700, 126, 0, 0], // only in books
      ],
      {
        gstinCol: 0,
        supplierCol: 1,
        invoiceNoCol: 2,
        invoiceDateCol: 3,
        taxableCol: 4,
        igstCol: 5,
        cgstCol: 6,
        sgstCol: 7,
        cessCol: null,
        totalCol: null,
      },
      "books",
    ).invoices;

    const recon = reconcileInvoices({
      books,
      portal,
      options: { amountTolerance: 1, dateWindowDays: 3, fuzzyThreshold: 0.85 },
    });

    expect(recon.summary.exactCount).toBe(1);
    expect(recon.summary.looseCount).toBe(1);
    expect(recon.summary.mismatchCount).toBe(1);
    expect(recon.summary.onlyInBooksCount).toBe(1);
    expect(recon.summary.onlyIn2bCount).toBe(1);
  });
});
