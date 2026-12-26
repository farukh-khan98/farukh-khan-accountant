export interface ReconColumnMapping {
  gstinCol: number;
  supplierCol: number | null;
  invoiceNoCol: number;
  invoiceDateCol: number | null;
  taxableCol: number;
  igstCol: number | null;
  cgstCol: number | null;
  sgstCol: number | null;
  cessCol: number | null;
  totalCol: number | null;
  itcFlagCol?: number | null;
  docTypeCol?: number | null;
}

export interface ReconInvoiceRow {
  rowId: string;
  source: "2b" | "books";
  gstin: string;
  supplierName: string;
  invoiceNo: string;
  exactKey: string;
  looseKey: string;
  invoiceDate: string; // YYYY-MM-DD or ""
  dateEpochDays: number | null;
  taxable: number;
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
  total: number;
  itcAvailableFlag?: string;
}

export type MatchKind = "exact" | "loose" | "fuzzy" | "manual" | "mismatch";

export interface ReconMatchedPair {
  id: string;
  matchKind: MatchKind;
  similarity: number;
  book: ReconInvoiceRow;
  portal: ReconInvoiceRow;
  taxableDiff: number;
  igstDiff: number;
  cgstDiff: number;
  sgstDiff: number;
  cessDiff: number;
  totalDiff: number;
}

export interface ReconToleranceOptions {
  amountTolerance: number; // default 1 rupee
  percentTolerance?: number; // optional %
  dateWindowDays: number; // default 3 days for fuzzy
  fuzzyThreshold: number; // default 0.85
}

export interface ReconSummary {
  booksCount: number;
  portalCount: number;
  b2cIgnoredBooks: number;
  b2cIgnoredPortal: number;
  matchedCount: number;
  exactCount: number;
  looseCount: number;
  fuzzyCount: number;
  mismatchCount: number;
  onlyInBooksCount: number;
  onlyIn2bCount: number;
  matchedTaxTotal: number;
  mismatchDiffTotal: number;
  onlyInBooksTaxTotal: number;
  onlyIn2bTaxTotal: number;
}

export interface ReconResult {
  summary: ReconSummary;
  matched: ReconMatchedPair[];
  mismatched: ReconMatchedPair[];
  onlyInBooks: ReconInvoiceRow[];
  onlyIn2b: ReconInvoiceRow[];
}
