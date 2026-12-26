import { roundHalfUp } from "../money";
import { levenshteinRatio } from "./normalise";
import type {
  MatchKind,
  ReconInvoiceRow,
  ReconMatchedPair,
  ReconResult,
  ReconSummary,
  ReconToleranceOptions,
} from "./types";

function isWithinTolerance(book: ReconInvoiceRow, portal: ReconInvoiceRow, opts: ReconToleranceOptions): boolean {
  const pctTol = opts.percentTolerance ? (Math.abs(portal.total) * opts.percentTolerance) / 100 : 0;
  const tol = Math.max(opts.amountTolerance, pctTol) + 0.001; // decimals such as 100.5 - 99.5 are not exact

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

export function buildPair(
  book: ReconInvoiceRow,
  portal: ReconInvoiceRow,
  matchKind: MatchKind,
  similarity: number,
  idx: number | string,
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

const taxSum = (r: ReconInvoiceRow) => r.igst + r.cgst + r.sgst + r.cess;

/** Counts and totals for the current lists; also used after a manual match. */
export function summarise(
  lists: Pick<ReconResult, "matched" | "mismatched" | "onlyInBooks" | "onlyIn2b">,
  counts: Pick<ReconSummary, "booksCount" | "portalCount" | "b2cIgnoredBooks" | "b2cIgnoredPortal">,
): ReconSummary {
  const { matched, mismatched, onlyInBooks, onlyIn2b } = lists;
  const ofKind = (kind: MatchKind) => matched.filter((m) => m.matchKind === kind).length;
  return {
    booksCount: counts.booksCount,
    portalCount: counts.portalCount,
    b2cIgnoredBooks: counts.b2cIgnoredBooks,
    b2cIgnoredPortal: counts.b2cIgnoredPortal,
    matchedCount: matched.length,
    exactCount: ofKind("exact"),
    looseCount: ofKind("loose"),
    fuzzyCount: ofKind("fuzzy"),
    mismatchCount: mismatched.length,
    onlyInBooksCount: onlyInBooks.length,
    onlyIn2bCount: onlyIn2b.length,
    matchedTaxTotal: roundHalfUp(matched.reduce((s, m) => s + taxSum(m.portal), 0), 2),
    mismatchDiffTotal: roundHalfUp(mismatched.reduce((s, m) => s + (m.igstDiff + m.cgstDiff + m.sgstDiff + m.cessDiff), 0), 2),
    onlyInBooksTaxTotal: roundHalfUp(onlyInBooks.reduce((s, r) => s + taxSum(r), 0), 2),
    onlyIn2bTaxTotal: roundHalfUp(onlyIn2b.reduce((s, r) => s + taxSum(r), 0), 2),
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

  // Pairs each invoice left in the books with the closest one left in 2B under the same GSTIN and invoice key
  const pairByKey = (keyOf: (r: ReconInvoiceRow) => string, needsTolerance: boolean, kind: MatchKind, similarity: number, into: ReconMatchedPair[]) => {
    const index = new Map<string, number[]>();
    portal.forEach((p, pIdx) => {
      if (usedPortal.has(pIdx)) return;
      const key = `${p.gstin}|${keyOf(p)}`;
      const at = index.get(key);
      if (at) at.push(pIdx);
      else index.set(key, [pIdx]);
    });
    books.forEach((b, bIdx) => {
      if (usedBooks.has(bIdx)) return;
      let bestP: number | null = null;
      let bestDiff = Infinity;
      for (const pIdx of index.get(`${b.gstin}|${keyOf(b)}`) ?? []) {
        const p = portal[pIdx];
        if (usedPortal.has(pIdx) || (needsTolerance && !isWithinTolerance(b, p, options))) continue;
        const diff = Math.abs(b.total - p.total);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestP = pIdx;
        }
      }
      if (bestP === null) return;
      usedBooks.add(bIdx);
      usedPortal.add(bestP);
      into.push(buildPair(b, portal[bestP], kind, similarity, ++pairSeq));
    });
  };

  onProgress?.(15, "Matching same invoice numbers...");
  pairByKey((r) => r.exactKey, true, "exact", 1, matched);

  onProgress?.(40, "Matching numbers written differently...");
  pairByKey((r) => r.looseKey, true, "loose", 0.98, matched);

  onProgress?.(65, "Looking for similar invoice numbers...");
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

  onProgress?.(85, "Checking amounts that differ...");
  pairByKey((r) => r.looseKey, false, "mismatch", 1, mismatched);

  const onlyInBooks = books.filter((_, idx) => !usedBooks.has(idx));
  const onlyIn2b = portal.filter((_, idx) => !usedPortal.has(idx));

  onProgress?.(100, "Done");

  const lists = { matched, mismatched, onlyInBooks, onlyIn2b };
  return { ...lists, summary: summarise(lists, { booksCount: books.length, portalCount: portal.length, b2cIgnoredBooks, b2cIgnoredPortal }) };
}
