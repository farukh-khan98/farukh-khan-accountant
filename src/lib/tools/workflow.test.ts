import { describe, expect, it } from "vitest";
import { defaultComplianceDates, defaultComplianceRules } from "@/data/taxConfig";
import { buildIcsContent, getComplianceForMonth, googleCalendarUrl } from "./dates";
import { addMonths, formatDmy, monthWeeks, parseDmy } from "./dateInput";
import { calculateCompaniesActSchedule, calculateItDepreciationSchedule } from "./depreciation";
import { calculateInvoice, invoiceNumberError, invoiceProblems, invoiceSheet } from "./invoice";
import {
  buildZipArchive,
  findHeaderRow,
  fixDatesAndNumbersInTable,
  mergeTables,
  parseFlexibleNumber,
  removeDuplicatesFromTable,
  splitTableByColumn,
  suggestFixColumns,
  trimAndCleanTextInTable,
  uniqueNames,
} from "./excel";
import {
  bankToTallySheet,
  cleanBankStatement,
  DEFAULT_CATEGORY_RULES,
  detectBankColumns,
  detectBankHeaderRow,
  parseBankNarration,
} from "./bank";
import {
  buildTallyXml,
  detectTallyColumns,
  guessLedgerGroups,
  parseTallyVouchers,
} from "./tally";
import { detectReconColumns, mapRowsToReconInvoices, normaliseLooseInvoice, parseGstr2bJson, readPortalSheets } from "./recon/normalise";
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
    expect(ics).toContain("TRIGGER:-P1DT15H");
  });

  it("keeps ICS lines within 75 bytes without losing text, and fills in the Google link", () => {
    const december = getComplianceForMonth(defaultComplianceDates, defaultComplianceRules, 2026, 12);
    const ics = buildIcsContent(december);
    expect(Math.max(...ics.split("\r\n").map((l) => new TextEncoder().encode(l).length))).toBeLessThanOrEqual(75);
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded.match(/BEGIN:VEVENT/g)).toHaveLength(december.length);
    for (const e of december) expect(unfolded).toContain(`Source: ${e.source}`);

    const entry = { ...december[0], dueDate: "2026-12-30", extendedTo: "2026-12-31" };
    const url = new URL(googleCalendarUrl(entry));
    expect(url.searchParams.get("dates")).toBe("20261231/20270101");
    expect(url.searchParams.get("text")).toContain(entry.title);
  });
});

describe("Date field", () => {
  it("reads typed dates day first and refuses impossible ones", () => {
    for (const text of ["1/4/2026", "01-04-2026", "01.04.2026", "01042026", " 01/04/2026 "]) expect(parseDmy(text)).toBe("2026-04-01");
    for (const text of ["", "31/02/2026", "29/02/2026", "04/2026", "2026-04-01", "1/4/26"]) expect(parseDmy(text)).toBeUndefined();
    expect(parseDmy("29/02/2028")).toBe("2028-02-29");
    expect(formatDmy("2026-04-01")).toBe("01/04/2026");
    expect(formatDmy("")).toBe("");
  });

  it("keeps the calendar on real dates across month ends and years", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonths("2028-02-29", -12)).toBe("2027-02-28");
    const april = monthWeeks("2026-04-15");
    expect(april).toHaveLength(6);
    expect(april[0][0]).toBe("2026-03-29");
    expect(april[0][3]).toBe("2026-04-01");
    expect(new Set(april.flat()).size).toBe(42);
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

  it("keeps CGST equal to SGST, and puts the whole invoice in the Excel sheet", () => {
    const lines = [
      { id: "1", description: "Bolt", hsnSac: "7318", quantity: 3, unit: "Kg", rate: 33.35, discountPercent: 10, gstRatePercent: 5 },
      { id: "2", description: "Fitting", hsnSac: "9987", quantity: 1.5, unit: "Hour", rate: 333.33, discountPercent: 0, gstRatePercent: 18 },
    ];
    const s = calculateInvoice({ sellerStateCode: "06", placeOfSupplyCode: "06", lines, otherCharges: 25, enableRoundOff: true });
    // 100.05 - 10.01 = 90.04 and 500.00 before tax
    expect(s.lines.map((l) => [l.taxableValue, l.cgst, l.sgst])).toEqual([[90.04, 2.25, 2.25], [500, 45, 45]]);
    expect([s.totalTaxable, s.totalTax, s.beforeRoundOff, s.roundOff, s.grandTotal]).toEqual([590.04, 94.5, 709.54, 0.46, 710]);

    const details = {
      seller: { name: "A Co", address: "Line 1\nHisar", gstin: "06ABCCE1234F1Z6", pan: "ABCCE1234F", bankDetails: "Bank 1", notes: "", terms: "Pay soon" },
      buyer: { name: "B Co", address: "Delhi", gstin: "" },
      number: "INV/2026-27/001",
      date: "2026-12-26",
    };
    const sheet = invoiceSheet(details, s, "06 — Haryana", "SGST");
    expect(sheet.headers[0]).toBe("Tax Invoice");
    expect(sheet.rows).toContainEqual(["Date", "26/12/2026"]);
    expect(sheet.rows).toContainEqual(["", "Total", "", "", "", "", "", 590.04, "", 47.25, 47.25, 684.54]);
    expect(sheet.rows[sheet.boldRows![1]].filter(Boolean)).toEqual(["Grand Total", 710]);

    const states = [{ code: "06", name: "Haryana" }];
    const rates = [{ rate: 5, label: "" }, { rate: 18, label: "" }, { rate: 12, label: "", historical: true }];
    expect(invoiceProblems(details, lines, states, rates)).toEqual([]);
    expect(invoiceProblems({ ...details, seller: { ...details.seller, gstin: "06ABCCE1234F1Z7" }, number: "" }, [{ ...lines[0], rate: 0, gstRatePercent: 12 }], states, rates)).toHaveLength(4);
    expect(invoiceNumberError("INVOICE/2026-27/001")).toContain("16");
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

describe("file tools with real-world files", () => {
  const A = "07AAACA1111A1Z5";

  it("reads the GST portal's two-line headings, its credit note sheet, and bills split over tax rates", () => {
    const n = null;
    const b2b = [
      ["Goods and Services Tax - GSTR-2B"],
      ["GSTIN of supplier", "Trade/Legal name", "Invoice Details", n, n, n, "Taxable Value (₹)", "Tax Amount", n, n, n],
      [n, n, "Invoice number", "Invoice type", "Invoice Date", "Invoice Value(₹)", n, "Integrated Tax(₹)", "Central Tax(₹)", "State/UT Tax(₹)", "Cess(₹)"],
      [A, "ALPHA", "INV/001", "Regular", "05/11/2026", 3400, 1000, 50, 0, 0, 0],
      [A, "ALPHA", "INV/001", "Regular", "05/11/2026", 3400, 2000, 350, 0, 0, 0],
    ];
    const cdnr = [
      ["GSTIN of supplier", "Trade/Legal name", "Credit note/Debit note details", n, n, n, "Taxable Value (₹)", "Tax Amount"],
      [n, n, "Note number", "Note type", "Note date", "Note Value (₹)", n, "Integrated Tax(₹)"],
      [A, "ALPHA", "CN-5", "Credit Note", "25/11/2026", 1180, 1000, 180],
    ];
    const read = readPortalSheets([{ sheetName: "Read me", grid: [["a"], ["b"]] }, { sheetName: "B2B", grid: b2b }, { sheetName: "B2B-CDNR", grid: cdnr }])!;
    const { invoices } = mapRowsToReconInvoices(read.rows, detectReconColumns(read.headers), "2b");
    expect(invoices).toHaveLength(1);
    expect(invoices[0]).toMatchObject({ supplierName: "ALPHA", invoiceNo: "INV/001", taxable: 3000, igst: 400, total: 3400 });
    expect(read.notes[0]).toMatchObject({ invoiceNo: "CN-5", taxable: -1000, igst: -180 });
    expect(normaliseLooseInvoice("INV/001")).toBe(normaliseLooseInvoice("inv-1"));
  });

  it("does not take rate, posting date or state columns for amounts and dates", () => {
    const h = ["Posting Date", "Party Name", "Supplier GSTIN", "State", "Invoice No", "Invoice Date", "Taxable Value", "IGST Rate", "IGST Amount", "SGST Amount", "Total GST", "Invoice Value"];
    const m = detectReconColumns(h);
    expect([m.supplierCol, m.gstinCol, m.invoiceNoCol, m.invoiceDateCol, m.taxableCol, m.igstCol, m.sgstCol, m.totalCol]).toEqual([1, 2, 4, 5, 6, 8, 9, 11]);
  });

  const bank = (grid: Array<Array<string | number | null>>) =>
    cleanBankStatement({ rows: grid.slice(1), mapping: detectBankColumns(grid[0].map(String)), rules: DEFAULT_CATEGORY_RULES });

  it("reads common bank layouts and leaves out totals", () => {
    const hdfc = bank([
      ["Date", "Narration", "Chq./Ref.No.", "Value Dt", "Withdrawal Amt.", "Deposit Amt.", "Closing Balance"],
      ["01/04/26", "UPI-SWIGGY-SWIGGY@AXISBANK-UTIB0000100-412345678901-FOOD", "412345678901", "01/04/26", 500, null, 9500],
      ["02/04/26", "NEFT CR-ICIC0000104-ACME CORP-ME-ICIN12345678", "ICIN12345678", "02/04/26", null, 2000, 11500],
      [null, "STATEMENT SUMMARY :-", null, null, null, null, null],
      [45000, "1", null, null, 500, 2000, 11500],
    ]);
    expect(hdfc.rows.map((r) => [r.mode, r.counterparty])).toEqual([["UPI", "SWIGGY"], ["NEFT", "ACME CORP"]]);
    expect([hdfc.totalDebit, hdfc.totalCredit, hdfc.balanceMismatchCount]).toEqual([500, 2000, 0]);

    const kotak = bank([
      ["Date", "Description", "Amount", "Dr / Cr", "Balance"],
      ["01/04/2026 10:15:00", "ATM WDL", "500.00", "DR", "9,500.00 Cr"],
      ["02/04/2026 11:00:00", "BY CASH", "2,000.00", "CR", "11,500.00 Cr"],
    ]);
    expect([kotak.totalDebit, kotak.totalCredit, kotak.balanceMismatchCount]).toEqual([500, 2000, 0]);
  });

  it("checks newest-first balances, real duplicates and whole-word ledger rules", () => {
    const res = bank([
      ["Txn Date", "Description", "Debit", "Credit", "Balance"],
      ["3 Apr 2026", "ATM WDL", "100", "", "800"],
      ["3 Apr 2026", "ATM WDL", "100", "", "900"],
      ["1 Apr 2026", "CURRENT ACCOUNT INTEREST", "", "10", "1,000"],
    ]);
    expect([res.balanceMismatchCount, res.duplicateCount]).toEqual([0, 0]);
    expect(res.rows[2].ledger).toBe("Uncategorised");
  });

  it("keeps vouchers with a problem out of the Tally file, and reads blank repeat cells and bank sheets", () => {
    const h = ["Date", "Voucher Type", "Voucher Number", "Ledger Name", "Debit", "Credit", "Narration"];
    const parsed = parseTallyVouchers({
      mapping: detectTallyColumns(h),
      defaultVoucherType: "Purchase",
      rows: [
        ["15-04-2026", "Credit Note", "C1", "Sales", 100, null],
        [null, null, null, "ABC", null, 100],
        ["16-04-2026", "Purchase", "P2", "Purchase", 100, 0],
        ["16-04-2026", "Purchase", "P2", "ABC", 0, 90],
        ["17-04-2026", "Purchase", "P3", "Purchase", 50, 0],
        ["17-04-2026", "Purchase", "P3", "ABC", 0, 50],
        ["bad", "Purchase", "P3", "GST", 9, 0],
      ],
    });
    expect(parsed.vouchers.map((v) => [v.voucherType, v.voucherNumber])).toEqual([["Credit Note", "C1"]]);
    expect([parsed.skippedCount, parsed.issues.length]).toEqual([2, 2]);
    expect(guessLedgerGroups(parsed.vouchers).get("abc")).toBe("Sundry Debtors");

    const sheet = bankToTallySheet(bank([["Date", "Narration", "Debit", "Credit"], ["01/04/2026", "SWIGGY", "50", ""], ["02/04/2026", "X", "", "70"]]).rows, "HDFC Bank");
    const back = parseTallyVouchers({ rows: sheet.rows, mapping: detectTallyColumns(sheet.headers), defaultVoucherType: "Journal" });
    expect(back.issues).toEqual([]);
    expect(back.vouchers.map((v) => [v.voucherType, v.entries.find((e) => e.isDebit)?.ledgerName])).toEqual([["Payment", "Staff Welfare"], ["Receipt", "HDFC Bank"]]);
  });

  it("keeps every column and every group in the Excel toolkit", () => {
    const merged = mergeTables([
      { name: "a", headers: ["Party ", "Amount", "Amount"], rows: [["A", 1, 2]] },
      { name: "b", headers: ["AMOUNT", "party"], rows: [[3, "B"]] },
    ]);
    expect(merged.rows).toEqual([["A", 1, 2], ["B", 3, null]]);
    expect(splitTableByColumn(["S"], [["Delhi"], ["DELHI "], [null]], 0).map((g) => [g.groupKey, g.rows.length])).toEqual([["Delhi", 2], ["Blank", 1]]);
    expect(uniqueNames(["Branch A", "branch a", "Branch AB"], 8)).toEqual(["Branch A", "bran (2)", "Bran (3)"]);
    expect(removeDuplicatesFromTable(["ID"], [[null], [null], ["a"], ["A"]], [0], { keep: "last" }).rows).toEqual([[null], [null], ["A"]]);
    expect(findHeaderRow([["ABC Ltd"], [null], ["Date", "Party", "Amount"], ["1", "2", "3"]])).toBe(2);
    expect(suggestFixColumns(["Date", "Amount", "Phone No"], [["15/04/2026", "₹1,200", "9876543210"]])).toEqual({ dateColumns: [0], numberColumns: [1] });
    expect(["(4,500.00)", "500/-", "-₹20", "Rs. 1,000", "12a"].map((x) => parseFlexibleNumber(x))).toEqual([-4500, 500, -20, 1000, null]);
    expect(trimAndCleanTextInTable(["P"], [["a\u200Bbc (india)\u00A0 ltd"]], [0], { caseMode: "title" }).rows[0][0]).toBe("Abc (India) Ltd");
  });
});
