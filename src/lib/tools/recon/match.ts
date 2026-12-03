import { roundHalfUp } from "../money";
import { levenshteinRatio } from "./normalise";
import type {
  MatchKind,
  ReconInvoiceRow,
  ReconMatchedPair,
  ReconResult,
  ReconToleranceOptions,
} from "./types";

function isWithinTolerance(book: ReconInvoiceRow, portal: ReconInvoiceRow, opts: ReconToleranceOptions): boolean {
  const pctTol = opts.percentTolerance ? (Math.abs(portal.total) * opts.percentTolerance) / 100 : 0;
  const tol = Math.max(opts.amountTolerance, pctTol);

  const bookTax = book.igst + book.cgst + book.sgst + book.cess;
  const portalTax = portal.igst + portal.cgst + portal.sgst + portal.cess;

  return (
    Math.abs(book.taxable - portal.taxable) <= tol &&
    Math.abs(bookTax - portalTax) <= tol &&
    Math.abs(book.igst - portal.igst) <= tol &&
    Math.abs(book.cgst - portal.cgst) <= tol &&
    Math.abs(book.sgst - portal.sgst) <= tol
  );
}

function buildPair(
  book: ReconInvoiceRow,
  portal: ReconInvoiceRow,
  matchKind: MatchKind,
  similarity: number,
  idx: number,
): ReconMatchedPair {
  return {
    id: `pair-${idx}`,
    matchKind,
    similarity: roundHalfUp(similarity, 3),
    book,
    portal,
    taxableDiff: roundHalfUp(book.taxable - portal.taxable, 2),
    igstDiff: roundHalfUp(book.igst - portal.igst, 2),
    cgstDiff: roundHalfUp(book.cgst - portal.cgst, 2),
    sgstDiff: roundHalfUp(book.sgst - portal.sgst, 2),
    cessDiff: roundHalfUp(book.cess - portal.cess, 2),
    totalDiff: roundHalfUp(book.total - portal.total, 2),
  };
}

export function reconcileInvoices(params: {
  books: ReconInvoiceRow[];
  portal: ReconInvoiceRow[];
  b2cIgnoredBooks?: number;
  b2cIgnoredPortal?: number;
  options: ReconToleranceOptions;
  onProgress?: (percent: number, stage: string) => void;
}): ReconResult {
  const { books, portal, options, b2cIgnoredBooks = 0, b2cIgnoredPortal = 0, onProgress } = params;

  const usedBooks = new Set<number>();
  const usedPortal = new Set<number>();

  // Index portal rows by GSTIN for fast O(N) per-supplier lookups (handles 50k rows cleanly)
  const portalByGstin = new Map<string, number[]>();
  portal.forEach((p, idx) => {
    const arr = portalByGstin.get(p.gstin);
    if (arr) arr.push(idx);
    else portalByGstin.set(p.gstin, [idx]);
  });

  const matched: ReconMatchedPair[] = [];
  const mismatched: ReconMatchedPair[] = [];
  let pairSeq = 0;

  onProgress?.(15, "Pass 1: Exact matching...");
  // Pass 1: Exact GSTIN + exactKey + within tolerance
  for (let bIdx = 0; bIdx < books.length; bIdx++) {
    const b = books[bIdx];
    const candidates = portalByGstin.get(b.gstin);
    if (!candidates) continue;

    let bestP: number | null = null;
    let bestDiff = Infinity;
    for (const pIdx of candidates) {
      if (usedPortal.has(pIdx)) continue;
      const p = portal[pIdx];
      if (p.exactKey === b.exactKey && isWithinTolerance(b, p, options)) {
        const diff = Math.abs(b.total - p.total);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestP = pIdx;
        }
      }
    }
    if (bestP !== null) {
      usedBooks.add(bIdx);
      usedPortal.add(bestP);
      matched.push(buildPair(b, portal[bestP], "exact", 1, ++pairSeq));
    }
  }

  onProgress?.(40, "Pass 2: Loose invoice number matching...");
  // Pass 2: Same GSTIN + looseKey + within tolerance
  for (let bIdx = 0; bIdx < books.length; bIdx++) {
    if (usedBooks.has(bIdx)) continue;
    const b = books[bIdx];
    const candidates = portalByGstin.get(b.gstin);
    if (!candidates) continue;

    let bestP: number | null = null;
    let bestDiff = Infinity;
    for (const pIdx of candidates) {
      if (usedPortal.has(pIdx)) continue;
      const p = portal[pIdx];
      if (p.looseKey === b.looseKey && isWithinTolerance(b, p, options)) {
        const diff = Math.abs(b.total - p.total);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestP = pIdx;
        }
      }
    }
    if (bestP !== null) {
      usedBooks.add(bIdx);
      usedPortal.add(bestP);
      matched.push(buildPair(b, portal[bestP], "loose", 0.98, ++pairSeq));
    }
  }

  onProgress?.(65, "Pass 3: Fuzzy invoice matching...");
  // Pass 3: Same GSTIN + Levenshtein >= threshold + date window + within tolerance
  interface FuzzyCandidate {
    bIdx: number;
    pIdx: number;
    score: number;
  }
  const fuzzyCandidates: FuzzyCandidate[] = [];
  for (let bIdx = 0; bIdx < books.length; bIdx++) {
    if (usedBooks.has(bIdx)) continue;
    const b = books[bIdx];
    const candidates = portalByGstin.get(b.gstin);
    if (!candidates) continue;

    for (const pIdx of candidates) {
      if (usedPortal.has(pIdx)) continue;
      const p = portal[pIdx];
      if (b.dateEpochDays !== null && p.dateEpochDays !== null) {
        if (Math.abs(b.dateEpochDays - p.dateEpochDays) > options.dateWindowDays) continue;
      }
      if (!isWithinTolerance(b, p, options)) continue;
      const sim = levenshteinRatio(b.looseKey, p.looseKey);
      if (sim >= options.fuzzyThreshold) {
        fuzzyCandidates.push({ bIdx, pIdx, score: sim });
      }
    }
  }
  fuzzyCandidates.sort((a, b) => b.score - a.score);
  for (const fc of fuzzyCandidates) {
    if (usedBooks.has(fc.bIdx) || usedPortal.has(fc.pIdx)) continue;
    usedBooks.add(fc.bIdx);
    usedPortal.add(fc.pIdx);
    matched.push(buildPair(books[fc.bIdx], portal[fc.pIdx], "fuzzy", fc.score, ++pairSeq));
  }

  onProgress?.(85, "Pass 4: Value mismatch detection...");
  // Pass 4: Same GSTIN + exact or loose invoice key, amounts differ beyond tolerance
  for (let bIdx = 0; bIdx < books.length; bIdx++) {
    if (usedBooks.has(bIdx)) continue;
    const b = books[bIdx];
    const candidates = portalByGstin.get(b.gstin);
    if (!candidates) continue;

    let bestP: number | null = null;
    let bestDiff = Infinity;
    for (const pIdx of candidates) {
      if (usedPortal.has(pIdx)) continue;
      const p = portal[pIdx];
      if (p.exactKey === b.exactKey || p.looseKey === b.looseKey) {
        const diff = Math.abs(b.total - p.total);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestP = pIdx;
        }
      }
    }
    if (bestP !== null) {
      usedBooks.add(bIdx);
      usedPortal.add(bestP);
      mismatched.push(buildPair(b, portal[bestP], "mismatch", 1, ++pairSeq));
    }
  }

  const onlyInBooks = books.filter((_, idx) => !usedBooks.has(idx));
  const onlyIn2b = portal.filter((_, idx) => !usedPortal.has(idx));

  onProgress?.(100, "Done");

  const taxSum = (r: ReconInvoiceRow) => r.igst + r.cgst + r.sgst + r.cess;

  return {
    summary: {
      booksCount: books.length,
      portalCount: portal.length,
      b2cIgnoredBooks,
      b2cIgnoredPortal,
      matchedCount: matched.length,
      exactCount: matched.filter((m) => m.matchKind === "exact").length,
      looseCount: matched.filter((m) => m.matchKind === "loose").length,
      fuzzyCount: matched.filter((m) => m.matchKind === "fuzzy").length,
      mismatchCount: mismatched.length,
      onlyInBooksCount: onlyInBooks.length,
      onlyIn2bCount: onlyIn2b.length,
      matchedTaxTotal: roundHalfUp(matched.reduce((s, m) => s + taxSum(m.portal), 0), 2),
      mismatchDiffTotal: roundHalfUp(
        mismatched.reduce((s, m) => s + (m.igstDiff + m.cgstDiff + m.sgstDiff + m.cessDiff), 0),
        2,
      ),
      onlyInBooksTaxTotal: roundHalfUp(onlyInBooks.reduce((s, r) => s + taxSum(r), 0), 2),
      onlyIn2bTaxTotal: roundHalfUp(onlyIn2b.reduce((s, r) => s + taxSum(r), 0), 2),
    },
    matched,
    mismatched,
    onlyInBooks,
    onlyIn2b,
  };
}
