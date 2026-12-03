import { type CellScalar, parseFlexibleDate, parseFlexibleNumber } from "../excel";
import { roundHalfUp } from "../money";
import type { ReconColumnMapping, ReconInvoiceRow } from "./types";

const MS_PER_DAY = 86_400_000;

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

export function normaliseLooseInvoice(raw: unknown): string {
  const s = normaliseExactInvoice(raw).replace(/[\s/\-_.,]/g, "");
  return s.replace(/^0+(?=\d|[A-Z])/, "") || s;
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

export function detectReconHeaderRow(grid: CellScalar[][]): number {
  const maxCheck = Math.min(20, grid.length);
  let best = 0;
  let bestScore = -1;
  for (let r = 0; r < maxCheck; r++) {
    let score = 0;
    for (const c of grid[r]) {
      const s = String(c ?? "").toLowerCase().trim();
      if (/gstin/.test(s)) score += 3;
      if (/invoice\s*(no|num|number)|bill\s*no|doc\s*no/.test(s)) score += 3;
      if (/taxable/.test(s)) score += 2;
      if (/igst|cgst|sgst/.test(s)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return best;
}

export function detectReconColumns(headers: string[]): ReconColumnMapping {
  const norm = headers.map((h) => h.toLowerCase().trim());
  const findCol = (re: RegExp) => {
    const i = norm.findIndex((h) => re.test(h));
    return i >= 0 ? i : null;
  };

  return {
    gstinCol: findCol(/gstin|uin/) ?? 0,
    supplierCol: findCol(/trade|supplier|party|vendor|legal\s*name|name/),
    invoiceNoCol: findCol(/invoice\s*(no|num|number)|inv\s*no|bill\s*no|note\s*no|doc\s*no/) ?? Math.min(1, headers.length - 1),
    invoiceDateCol: findCol(/invoice\s*date|inv\s*date|bill\s*date|note\s*date|date/),
    taxableCol: findCol(/taxable/) ?? Math.min(2, headers.length - 1),
    igstCol: findCol(/igst|integrated/),
    cgstCol: findCol(/cgst|central/),
    sgstCol: findCol(/sgst|utgst|state/),
    cessCol: findCol(/cess/),
    totalCol: findCol(/invoice\s*val|total|grand|bill\s*amt|net\s*amt/),
    itcFlagCol: findCol(/itc\s*avail|eligib/),
    docTypeCol: findCol(/doc\s*type|note\s*type|type/),
  };
}

export function mapRowsToReconInvoices(
  rows: CellScalar[][],
  mapping: ReconColumnMapping,
  source: "2b" | "books",
): { invoices: ReconInvoiceRow[]; b2cIgnored: number } {
  const invoices: ReconInvoiceRow[] = [];
  let b2cIgnored = 0;

  rows.forEach((row, idx) => {
    const gstin = normaliseGstin(row[mapping.gstinCol]);
    const invoiceNo = String(row[mapping.invoiceNoCol] ?? "").trim();
    if (!invoiceNo && !gstin) return;
    if (!gstin) {
      b2cIgnored += 1;
      return;
    }

    const docType = mapping.docTypeCol != null ? String(row[mapping.docTypeCol] ?? "").toUpperCase() : "";
    const isCreditNote = /\b(CR|CN|CDNR|CREDIT)\b/.test(docType);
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
      rowId: `${source}-${idx + 1}`,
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

  return { invoices, b2cIgnored };
}

/** Parse GST portal GSTR-2B JSON export (`data.docdata.b2b` & `data.docdata.cdnr`). */
export function parseGstr2bJson(jsonText: string): { invoices: ReconInvoiceRow[]; b2cIgnored: number } {
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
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
      const txval = Number(inv.txval ?? 0);
      const igst = Number(inv.igst ?? 0);
      const cgst = Number(inv.cgst ?? 0);
      const sgst = Number(inv.sgst ?? 0);
      const cess = Number(inv.cess ?? 0);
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
      const txval = sign * Math.abs(Number(nt.txval ?? 0));
      const igst = sign * Math.abs(Number(nt.igst ?? 0));
      const cgst = sign * Math.abs(Number(nt.cgst ?? 0));
      const sgst = sign * Math.abs(Number(nt.sgst ?? 0));
      const cess = sign * Math.abs(Number(nt.cess ?? 0));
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

  return { invoices, b2cIgnored: 0 };
}
