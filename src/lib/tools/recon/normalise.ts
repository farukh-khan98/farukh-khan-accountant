import { type CellScalar, findColumn, parseFlexibleDate, parseFlexibleNumber } from "../excel";
import { roundHalfUp } from "../money";
import type { ReconColumnMapping, ReconInvoiceRow } from "./types";

const MS_PER_DAY = 86_400_000;
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]{3}$/;

export function normaliseGstin(raw: unknown): string {
  return String(raw ?? "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .trim();
}

export function normaliseExactInvoice(raw: unknown): string {
  return String(raw ?? "")
    .toUpperCase()
    .trim();
}

/** Ignores spaces, separators and leading zeros in every number, so INV/001 and INV-1 are the same. */
export function normaliseLooseInvoice(raw: unknown): string {
  return normaliseExactInvoice(raw)
    .replace(/\d+/g, (n) => n.replace(/^0+(?=\d)/, ""))
    .replace(/[\s/\-_.,]/g, "")
    .replace(/^0+(?=[A-Z])/, "");
}

export function levenshteinRatio(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) / Math.max(m, n) > 0.4) return 0;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  const dist = prev[n];
  return 1 - dist / Math.max(m, n);
}

const headingScore = (row: CellScalar[]): number => {
  let score = 0;
  for (const c of row) {
    const t = String(c ?? "").toLowerCase().trim();
    if (/gstin/.test(t)) score += 3;
    if (/(invoice|bill|note|doc\w*)\.?\s*(no|num)/.test(t)) score += 3;
    if (/taxable/.test(t)) score += 2;
    if (/igst|cgst|sgst|(integrated|central|state\/ut) tax/.test(t)) score += 2;
  }
  return score;
};

/** Part of a heading: names columns, and holds no amounts. */
const isHeadingRow = (row: CellScalar[] | undefined): boolean =>
  Boolean(row && headingScore(row) > 0 && !row.some((c) => typeof c === "number") && row.filter((c) => c !== null && String(c).trim()).length >= 3);

/**
 * Finds the headings and the rows under them. The GST portal writes its headings on two lines ("Invoice Details" over
 * "Invoice number", "Invoice Date"...), so the lower line fills in the names.
 */
export function readReconTable(grid: CellScalar[][]): { headers: string[]; rows: CellScalar[][] } {
  let best = 0;
  grid.slice(0, 40).forEach((row, r) => {
    if (headingScore(row) > headingScore(grid[best])) best = r;
  });
  const top = isHeadingRow(grid[best + 1]) ? best : isHeadingRow(grid[best - 1]) ? best - 1 : null;
  const lower = top === null ? best : top + 1;
  const upperRow = top === null ? [] : grid[top];
  const width = Math.max(upperRow.length, grid[lower].length);
  const headers = Array.from({ length: width }, (_, i) => String(grid[lower][i] ?? "").trim() || String(upperRow[i] ?? "").trim() || `Col ${i + 1}`);
  return { headers, rows: grid.slice(lower + 1) };
}

export function detectReconColumns(headers: string[]): ReconColumnMapping {
  const find = (patterns: RegExp[], skip?: RegExp) => findColumn(headers, patterns, skip);
  const rate = /\brate\b|^\S+ ?\(?%\)?$/;

  return {
    gstinCol: find([/(supplier|party|vendor).*gst|gst.*(supplier|party|vendor)/, /gstin|gst ?(no|num)|\buin\b/]) ?? 0,
    supplierCol: find([/trade|legal ?name/, /(supplier|party|vendor)('s)? ?name|name of/, /particulars|supplier|party|vendor|name/], /gst|invoice|bill|\bno\b|number|date|code|state/),
    invoiceNoCol:
      find([/supplier.*inv/, /inv(oice)?\.? ?(no|num|#)/, /(note|bill|doc\w*)\.? ?(no|num)/, /(voucher|vch)\.? ?(no|num)/, /invoice|bill/], /date|val|amount|type|period/) ??
      Math.min(1, headers.length - 1),
    invoiceDateCol: find([/inv(oice)?\.? ?da?te?/, /(note|bill|doc\w*)\.? ?date/, /date/], /filing|irn|period/),
    taxableCol: find([/taxable/, /assessable|basic/]) ?? Math.min(2, headers.length - 1),
    igstCol: find([/igst|integrated/], rate),
    cgstCol: find([/cgst|central/], rate),
    sgstCol: find([/sgst|utgst/, /state ?\/ ?ut|state tax/], rate),
    cessCol: find([/cess/], rate),
    totalCol: find([/(invoice|note|bill|doc\w*) ?(val|am|tot)/, /(grand|gross) ?total|total ?(invoice|bill|val|am)|net ?am/, /\btotal\b/], /tax|gst/),
    itcFlagCol: find([/itc ?avail|eligib/]),
    docTypeCol: find([/(note|doc\w*)\.? ?type/, /(voucher|vch|invoice)\.? ?type/, /^type$/]),
  };
}

/** Bills with several tax rates come as one line per rate. Adds those lines up; two identical lines stay, as a possible double entry. */
function mergeRateLines(invoices: ReconInvoiceRow[]): ReconInvoiceRow[] {
  const byInvoice = new Map<string, ReconInvoiceRow[]>();
  for (const inv of invoices) {
    const key = `${inv.gstin}|${inv.exactKey}|${inv.invoiceDate}|${inv.taxable < 0}`;
    const lines = byInvoice.get(key);
    if (lines) lines.push(inv);
    else byInvoice.set(key, [inv]);
  }
  const amounts = (i: ReconInvoiceRow) => [i.taxable, i.igst, i.cgst, i.sgst, i.cess].join("|");
  return [...byInvoice.values()].flatMap((lines) => {
    if (lines.length === 1 || !lines[0].exactKey || new Set(lines.map(amounts)).size < lines.length) return lines;
    const sum = (k: "taxable" | "igst" | "cgst" | "sgst" | "cess" | "total") => roundHalfUp(lines.reduce((n, l) => n + l[k], 0), 2);
    // The invoice value is usually repeated on every line; add it up only when it differs
    const sameTotal = lines.every((l) => l.total === lines[0].total);
    return [
      { ...lines[0], taxable: sum("taxable"), igst: sum("igst"), cgst: sum("cgst"), sgst: sum("sgst"), cess: sum("cess"), total: sameTotal ? lines[0].total : sum("total") },
    ];
  });
}

export function mapRowsToReconInvoices(
  rows: CellScalar[][],
  mapping: ReconColumnMapping,
  source: "2b" | "books",
  idPrefix: string = source,
): { invoices: ReconInvoiceRow[]; b2cIgnored: number } {
  const invoices: ReconInvoiceRow[] = [];
  let b2cIgnored = 0;

  rows.forEach((row, idx) => {
    const gstin = normaliseGstin(row[mapping.gstinCol]);
    const invoiceNo = String(row[mapping.invoiceNoCol] ?? "").trim();
    if (!invoiceNo && !gstin) return;
    // Total lines at the foot of a register are not invoices
    if (row.some((c) => /^(grand |sub ?)?totals?\b/i.test(String(c ?? "").trim())) && !GSTIN.test(gstin)) return;
    if (!gstin || /^(URP|UNREGISTERED|N\.?\/?A\.?|-+)$/.test(gstin)) {
      b2cIgnored += 1;
      return;
    }

    const docType = mapping.docTypeCol != null ? String(row[mapping.docTypeCol] ?? "").toUpperCase() : "";
    const isCreditNote = /\b(C|CR|CN|CRN|CDNR|CREDIT)\b(?!.*PURCHASE)/.test(docType);
    const sign = isCreditNote ? -1 : 1;

    const num = (col: number | null) => {
      if (col === null) return 0;
      const v = parseFlexibleNumber(row[col]);
      if (v === null) return 0;
      // Preserve existing negative sign if already negative; otherwise apply docType sign
      return v < 0 ? roundHalfUp(v, 2) : roundHalfUp(v * sign, 2);
    };

    const taxable = num(mapping.taxableCol);
    const igst = num(mapping.igstCol);
    const cgst = num(mapping.cgstCol);
    const sgst = num(mapping.sgstCol);
    const cess = num(mapping.cessCol);
    const explicitTotal = mapping.totalCol !== null ? num(mapping.totalCol) : null;
    const total =
      explicitTotal !== null && explicitTotal !== 0
        ? explicitTotal
        : roundHalfUp(taxable + igst + cgst + sgst + cess, 2);

    const parsedDate = mapping.invoiceDateCol !== null ? parseFlexibleDate(row[mapping.invoiceDateCol], true) : null;
    const invoiceDate = parsedDate
      ? `${parsedDate.getUTCFullYear()}-${String(parsedDate.getUTCMonth() + 1).padStart(2, "0")}-${String(
          parsedDate.getUTCDate(),
        ).padStart(2, "0")}`
      : "";
    const dateEpochDays = parsedDate ? Math.round(parsedDate.getTime() / MS_PER_DAY) : null;

    invoices.push({
      rowId: `${idPrefix}-${idx + 1}`,
      source,
      gstin,
      supplierName: mapping.supplierCol !== null ? String(row[mapping.supplierCol] ?? "").trim() : "",
      invoiceNo,
      exactKey: normaliseExactInvoice(invoiceNo),
      looseKey: normaliseLooseInvoice(invoiceNo),
      invoiceDate,
      dateEpochDays,
      taxable,
      igst,
      cgst,
      sgst,
      cess,
      total,
      itcAvailableFlag:
        mapping.itcFlagCol != null ? String(row[mapping.itcFlagCol] ?? "").trim() || undefined : undefined,
    });
  });

  return { invoices: mergeRateLines(invoices), b2cIgnored };
}

/**
 * Picks what to read from the GST portal's Excel file: invoices are on the "B2B" sheet, credit and debit notes on
 * "B2B-CDNR". Amended sheets (B2BA, B2B-CDNRA) are named in `amended` so the page can say they are not used.
 */
export function readPortalSheets(sheets: Array<{ sheetName: string; grid: CellScalar[][] }>): {
  headers: string[];
  rows: CellScalar[][];
  notes: ReconInvoiceRow[];
  amended: string[];
} | null {
  const filled = sheets.filter((s) => s.grid.length > 1);
  const name = (s: { sheetName: string }) => s.sheetName.trim().toLowerCase();
  const isNotes = (s: { sheetName: string }) => /cdnr$/.test(name(s));
  const isAmended = (s: { sheetName: string }) => /b2ba|cdnra/.test(name(s));
  const main =
    filled.find((s) => name(s) === "b2b") ??
    filled.find((s) => /b2b/.test(name(s)) && !isNotes(s) && !isAmended(s)) ??
    filled.find((s) => !isNotes(s) && !isAmended(s) && s.grid.slice(0, 40).some((r) => headingScore(r) >= 5)) ??
    filled[0];
  if (!main) return null;

  const read = (grid: CellScalar[][], prefix: string) => {
    const { headers, rows } = readReconTable(grid);
    return mapRowsToReconInvoices(rows, detectReconColumns(headers), "2b", prefix).invoices;
  };
  const hasInvoices = (s: { grid: CellScalar[][] }) => s.grid.some((r) => r.some((c) => GSTIN.test(normaliseGstin(c))));
  return {
    ...readReconTable(main.grid),
    notes: filled.filter((s) => s !== main && isNotes(s)).flatMap((s, i) => read(s.grid, `2b-note${i}`)),
    amended: filled.filter((s) => s !== main && isAmended(s) && hasInvoices(s)).map((s) => s.sheetName),
  };
}

/** An amount on the document itself, or the sum over its rate lines when the file gives only those. */
const docAmount = (doc: Record<string, unknown>, key: string): number => {
  if (doc[key] !== undefined && doc[key] !== null) return Number(doc[key]) || 0;
  const items = Array.isArray(doc.items) ? (doc.items as Array<Record<string, unknown>>) : [];
  return items.reduce((n, item) => n + (Number(item[key]) || 0), 0);
};

/** Parse GST portal GSTR-2B JSON export (`data.docdata.b2b` & `data.docdata.cdnr`). */
export function parseGstr2bJson(jsonText: string): { invoices: ReconInvoiceRow[]; b2cIgnored: number } {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    throw new Error("This JSON file could not be read. Download it again from the GST portal and try once more.");
  }
  const root = (parsed.data as Record<string, unknown>) ?? parsed;
  const docdata = (root.docdata as Record<string, unknown>) ?? root;
  const invoices: ReconInvoiceRow[] = [];
  let rowCounter = 0;

  const pushInv = (
    gstin: string,
    supplierName: string,
    invNo: string,
    invDateRaw: string,
    taxable: number,
    igst: number,
    cgst: number,
    sgst: number,
    cess: number,
    total: number,
    itcFlag?: string,
  ) => {
    rowCounter += 1;
    const d = parseFlexibleDate(invDateRaw, true);
    const invoiceDate = d
      ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
      : "";
    invoices.push({
      rowId: `2b-json-${rowCounter}`,
      source: "2b",
      gstin: normaliseGstin(gstin),
      supplierName,
      invoiceNo: invNo,
      exactKey: normaliseExactInvoice(invNo),
      looseKey: normaliseLooseInvoice(invNo),
      invoiceDate,
      dateEpochDays: d ? Math.round(d.getTime() / MS_PER_DAY) : null,
      taxable: roundHalfUp(taxable, 2),
      igst: roundHalfUp(igst, 2),
      cgst: roundHalfUp(cgst, 2),
      sgst: roundHalfUp(sgst, 2),
      cess: roundHalfUp(cess, 2),
      total: roundHalfUp(total, 2),
      itcAvailableFlag: itcFlag,
    });
  };

  const b2b = Array.isArray(docdata.b2b) ? docdata.b2b : [];
  for (const sup of b2b as Array<Record<string, unknown>>) {
    const gstin = String(sup.ctin ?? "");
    const supplierName = String(sup.trdnm ?? "");
    const invs = Array.isArray(sup.inv) ? sup.inv : [];
    for (const inv of invs as Array<Record<string, unknown>>) {
      const txval = docAmount(inv, "txval");
      const igst = docAmount(inv, "igst");
      const cgst = docAmount(inv, "cgst");
      const sgst = docAmount(inv, "sgst");
      const cess = docAmount(inv, "cess");
      const val = Number(inv.val ?? txval + igst + cgst + sgst + cess);
      pushInv(
        gstin,
        supplierName,
        String(inv.inum ?? ""),
        String(inv.dt ?? ""),
        txval,
        igst,
        cgst,
        sgst,
        cess,
        val,
        inv.itcavl ? String(inv.itcavl) : undefined,
      );
    }
  }

  const cdnr = Array.isArray(docdata.cdnr) ? docdata.cdnr : [];
  for (const sup of cdnr as Array<Record<string, unknown>>) {
    const gstin = String(sup.ctin ?? "");
    const supplierName = String(sup.trdnm ?? "");
    const nts = Array.isArray(sup.nt) ? sup.nt : [];
    for (const nt of nts as Array<Record<string, unknown>>) {
      const sign = String(nt.typ ?? "C").toUpperCase() === "D" ? 1 : -1;
      const txval = sign * Math.abs(docAmount(nt, "txval"));
      const igst = sign * Math.abs(docAmount(nt, "igst"));
      const cgst = sign * Math.abs(docAmount(nt, "cgst"));
      const sgst = sign * Math.abs(docAmount(nt, "sgst"));
      const cess = sign * Math.abs(docAmount(nt, "cess"));
      const val = sign * Math.abs(Number(nt.val ?? Math.abs(txval + igst + cgst + sgst + cess)));
      pushInv(
        gstin,
        supplierName,
        String(nt.ntnum ?? ""),
        String(nt.dt ?? ""),
        txval,
        igst,
        cgst,
        sgst,
        cess,
        val,
        nt.itcavl ? String(nt.itcavl) : undefined,
      );
    }
  }

  if (!invoices.length) throw new Error("No invoices found in this file. Choose the GSTR-2B JSON downloaded from the GST portal.");
  return { invoices, b2cIgnored: 0 };
}
