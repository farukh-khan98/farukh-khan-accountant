import { type CellScalar, parseFlexibleDate, parseFlexibleNumber } from "./excel";
import { roundHalfUp } from "./money";

export interface BankColumnMapping {
  dateCol: number;
  narrationCol: number;
  debitCol: number | null;
  creditCol: number | null;
  amountCol: number | null;
  drCrFlagCol: number | null;
  balanceCol: number | null;
  referenceCol: number | null;
}

export interface CategoryRule {
  id: string;
  keyword: string;
  ledger: string;
}

export interface CleanedBankRow {
  rowNumber: number;
  date: string;
  rawNarration: string;
  cleanNarration: string;
  mode: string;
  counterparty: string;
  reference: string;
  debit: number;
  credit: number;
  balance: number | null;
  expectedBalance: number | null;
  balanceMismatch: boolean;
  isDuplicate: boolean;
  ledger: string;
}

export interface BankCleanResult {
  rows: CleanedBankRow[];
  totalDebit: number;
  totalCredit: number;
  balanceMismatchCount: number;
  duplicateCount: number;
  uncategorisedCount: number;
}

export const DEFAULT_CATEGORY_RULES: CategoryRule[] = [
  { id: "r1", keyword: "SWIGGY", ledger: "Staff Welfare" },
  { id: "r2", keyword: "ZOMATO", ledger: "Staff Welfare" },
  { id: "r3", keyword: "AMAZON", ledger: "Office Expenses" },
  { id: "r4", keyword: "AIRTEL", ledger: "Telephone & Internet" },
  { id: "r5", keyword: "JIO", ledger: "Telephone & Internet" },
  { id: "r6", keyword: "SALARY", ledger: "Salary Payable" },
  { id: "r7", keyword: "RENT", ledger: "Rent Expense" },
  { id: "r8", keyword: "GST", ledger: "GST Payable / Input" },
  { id: "r9", keyword: "TDS", ledger: "TDS Payable" },
  { id: "r10", keyword: "CHARGES", ledger: "Bank Charges" },
];

export const DEFAULT_NOISE_PATTERNS = [
  "\\bTXN\\s*NO[:\\s]*[A-Z0-9]+",
  "\\bREF\\s*NO[:\\s]*[A-Z0-9]+",
  "/{2,}",
];

export function detectBankHeaderRow(grid: CellScalar[][]): number {
  const maxCheck = Math.min(20, grid.length);
  let bestRow = 0;
  let bestScore = -1;

  for (let r = 0; r < maxCheck; r++) {
    const cells = grid[r].map((c) => String(c ?? "").toLowerCase().trim());
    let score = 0;
    for (const c of cells) {
      if (/\bdate\b/.test(c)) score += 2;
      if (/narration|particular|description|remarks|details/.test(c)) score += 3;
      if (/debit|withdrawal|dr\b/.test(c)) score += 2;
      if (/credit|deposit|cr\b/.test(c)) score += 2;
      if (/balance/.test(c)) score += 2;
      if (/amount/.test(c)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestRow = r;
    }
  }
  return bestRow;
}

export function detectBankColumns(headers: string[]): BankColumnMapping {
  const norm = headers.map((h) => h.toLowerCase().trim());
  const findIdx = (re: RegExp) => {
    const i = norm.findIndex((h) => re.test(h));
    return i >= 0 ? i : null;
  };

  const dateCol = findIdx(/\b(txn\s*date|tran\s*date|value\s*date|date)\b/) ?? 0;
  const narrationCol = findIdx(/narration|particular|description|remarks|details/) ?? Math.min(1, headers.length - 1);
  const debitCol = findIdx(/\b(debit|withdrawal|dr\s*amt|debit\s*amount)\b/);
  const creditCol = findIdx(/\b(credit|deposit|cr\s*amt|credit\s*amount)\b/);
  const drCrFlagCol = findIdx(/^(dr\/cr|cr\/dr|type|txn\s*type|indicator)$/);
  const amountCol = debitCol === null && creditCol === null ? findIdx(/amount|amt/) : null;
  const balanceCol = findIdx(/balance|closing\s*bal/);
  const referenceCol = findIdx(/ref|chq|cheque|utr/);

  return { dateCol, narrationCol, debitCol, creditCol, amountCol, drCrFlagCol, balanceCol, referenceCol };
}

export function parseBankNarration(raw: string, noisePatterns: string[] = DEFAULT_NOISE_PATTERNS): {
  cleanNarration: string;
  mode: string;
  counterparty: string;
  reference: string;
} {
  let clean = raw.replace(/\s+/g, " ").trim();
  for (const pat of noisePatterns) {
    try {
      const re = new RegExp(pat, "gi");
      clean = clean.replace(re, " ");
    } catch (err) {
      console.debug("[bank] Skipping invalid noise regex", pat, err);
    }
  }
  clean = clean.replace(/\s+/g, " ").trim();

  // Extract payment mode, ref, counterparty for standard Indian bank formats
  let mode = "OTHER";
  let reference = "";
  let counterparty = "";

  const upiMatch = raw.match(/\bUPI[/-](\d{6,})[/-](?:[A-Z]{2}[/-])?([^/]+)/i);
  if (upiMatch) {
    mode = "UPI";
    reference = upiMatch[1].trim();
    counterparty = upiMatch[2].trim();
  } else {
    const neftMatch = raw.match(/\b(NEFT|IMPS|RTGS)[/-]([A-Z0-9]+)[/-]([^/]+)/i);
    if (neftMatch) {
      mode = neftMatch[1].toUpperCase();
      reference = neftMatch[2].trim();
      counterparty = neftMatch[3].trim();
    } else if (/\bATM\b/i.test(raw)) {
      mode = "ATM";
    } else if (/\bCHQ\b|\bCHEQUE\b|\bCLG\b/i.test(raw)) {
      mode = "CHEQUE";
    } else if (/\bACH\b|\bNACH\b|\bECS\b/i.test(raw)) {
      mode = "NACH/ECS";
    }
  }

  return { cleanNarration: clean, mode, counterparty, reference };
}

function formatIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function cleanBankStatement(params: {
  rows: CellScalar[][];
  mapping: BankColumnMapping;
  rules: CategoryRule[];
  noisePatterns?: string[];
  dayFirst?: boolean;
}): BankCleanResult {
  const { rows, mapping, rules, noisePatterns = DEFAULT_NOISE_PATTERNS, dayFirst = true } = params;
  const cleanedRows: CleanedBankRow[] = [];
  const seenTxnKeys = new Set<string>();

  let prevBalance: number | null = null;
  let totalDebit = 0;
  let totalCredit = 0;
  let balanceMismatchCount = 0;
  let duplicateCount = 0;
  let uncategorisedCount = 0;

  rows.forEach((rawRow, idx) => {
    const rawDate = rawRow[mapping.dateCol];
    const rawNarr = String(rawRow[mapping.narrationCol] ?? "").trim();

    // Skip empty separator / total rows with no date and no amount
    const parsedDate = parseFlexibleDate(rawDate, dayFirst);
    if (!parsedDate && !rawNarr) return;

    let debit = 0;
    let credit = 0;

    if (mapping.debitCol !== null || mapping.creditCol !== null) {
      const dVal = mapping.debitCol !== null ? parseFlexibleNumber(rawRow[mapping.debitCol]) : null;
      const cVal = mapping.creditCol !== null ? parseFlexibleNumber(rawRow[mapping.creditCol]) : null;
      debit = dVal !== null ? Math.abs(dVal) : 0;
      credit = cVal !== null ? Math.abs(cVal) : 0;
    } else if (mapping.amountCol !== null) {
      const amt = parseFlexibleNumber(rawRow[mapping.amountCol]);
      if (amt !== null) {
        if (mapping.drCrFlagCol !== null) {
          const flag = String(rawRow[mapping.drCrFlagCol] ?? "").trim().toUpperCase();
          if (flag.startsWith("C")) credit = Math.abs(amt);
          else debit = Math.abs(amt);
        } else {
          if (amt < 0) debit = Math.abs(amt);
          else credit = Math.abs(amt);
        }
      }
    }

    if (!parsedDate && debit === 0 && credit === 0) return;

    const balance = mapping.balanceCol !== null ? parseFlexibleNumber(rawRow[mapping.balanceCol]) : null;
    let expectedBalance: number | null = null;
    let balanceMismatch = false;

    if (prevBalance !== null && balance !== null) {
      expectedBalance = roundHalfUp(prevBalance + credit - debit, 2);
      if (Math.abs(expectedBalance - balance) > 0.02) {
        balanceMismatch = true;
        balanceMismatchCount += 1;
      }
    }
    if (balance !== null) prevBalance = balance;

    const parsedNarr = parseBankNarration(rawNarr, noisePatterns);
    const colRef = mapping.referenceCol !== null ? String(rawRow[mapping.referenceCol] ?? "").trim() : "";
    const reference = colRef || parsedNarr.reference;

    const upperNarr = rawNarr.toUpperCase();
    const matchedRule = rules.find((r) => r.keyword.trim() && upperNarr.includes(r.keyword.trim().toUpperCase()));
    const ledger = matchedRule ? matchedRule.ledger : "Uncategorised";
    if (ledger === "Uncategorised") uncategorisedCount += 1;

    const dateStr = parsedDate ? formatIsoDate(parsedDate) : String(rawDate ?? "");
    const dupKey = `${dateStr}|${debit.toFixed(2)}|${credit.toFixed(2)}|${parsedNarr.cleanNarration.toLowerCase()}`;
    const isDuplicate = seenTxnKeys.has(dupKey);
    if (isDuplicate) duplicateCount += 1;
    else seenTxnKeys.add(dupKey);

    totalDebit = roundHalfUp(totalDebit + debit, 2);
    totalCredit = roundHalfUp(totalCredit + credit, 2);

    cleanedRows.push({
      rowNumber: idx + 1,
      date: dateStr,
      rawNarration: rawNarr,
      cleanNarration: parsedNarr.cleanNarration,
      mode: parsedNarr.mode,
      counterparty: parsedNarr.counterparty,
      reference,
      debit,
      credit,
      balance,
      expectedBalance,
      balanceMismatch,
      isDuplicate,
      ledger,
    });
  });

  return {
    rows: cleanedRows,
    totalDebit,
    totalCredit,
    balanceMismatchCount,
    duplicateCount,
    uncategorisedCount,
  };
}
