import { type CellScalar, findColumn, parseFlexibleDate, parseFlexibleNumber } from "./excel";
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
  // Before GST: "NEFT CHARGES INCL GST" is a bank charge
  { id: "r10", keyword: "CHARGES", ledger: "Bank Charges" },
  { id: "r11", keyword: "CHGS", ledger: "Bank Charges" },
  { id: "r8", keyword: "GST", ledger: "GST Payable / Input" },
  { id: "r9", keyword: "TDS", ledger: "TDS Payable" },
];

export const DEFAULT_NOISE_PATTERNS = [
  "\\bTXN\\s*NO[:\\s]*[A-Z0-9]+",
  "\\bREF\\s*NO[:\\s]*[A-Z0-9]+",
  "/{2,}",
];

export function detectBankHeaderRow(grid: CellScalar[][]): number {
  const maxCheck = Math.min(40, grid.length);
  let bestRow = 0;
  let bestScore = -1;

  for (let r = 0; r < maxCheck; r++) {
    const cells = grid[r].map((c) => String(c ?? "").toLowerCase().trim());
    let score = 0;
    for (const c of cells) {
      if (c.length > 40) continue; // a sentence, not a heading
      if (/\bdate\b/.test(c)) score += 2;
      if (/narration|particular|description|remarks|details/.test(c)) score += 3;
      if (/debit|withdraw|\bdr\b/.test(c)) score += 2;
      if (/credit|deposit|\bcr\b/.test(c)) score += 2;
      if (/balance|^bal\b/.test(c)) score += 2;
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
  const find = (patterns: RegExp[], skip?: RegExp) => findColumn(headers, patterns, skip);
  const eitherSide = /\b(dr|debit|d) ?[/|-] ?(cr|credit|c)\b|\b(cr|credit|c) ?[/|-] ?(dr|debit|d)\b/;

  const debitCol = find([/withdraw/, /\bdebit/, /^dr\b|\bdr\.?\)?$/, /paid out|money out/], eitherSide);
  const creditCol = find([/deposit/, /\bcredit/, /^cr\b|\bcr\.?\)?$/, /paid in|money in/], eitherSide);
  const split = debitCol !== null || creditCol !== null;
  return {
    dateCol: find([/^(txn|tran|trans|transaction|posting|post)\.? ?date/, /^date/, /\bdate\b/, /\b(dt|date)\b/], /value/) ?? find([/value/]) ?? 0,
    narrationCol: find([/narration|particular|description/, /remark|details/], /date/) ?? Math.min(1, headers.length - 1),
    debitCol,
    creditCol,
    amountCol: split ? null : find([/amount|\bamt\b/], /balance/),
    drCrFlagCol: split ? null : find([eitherSide, /^(type|txn type|transaction type|indicator)$/], /amount|amt/),
    balanceCol: find([/closing ?bal/, /balance/, /^bal\b/]),
    referenceCol: find([/\bref/, /utr/, /\bch(e)?q|cheque/]),
  };
}

/** Reads "9,500.00 Cr" or "500.00(Dr)": the amount, and the side when the cell names one. */
function parseBankAmount(val: CellScalar | undefined): { amount: number; side: "D" | "C" | null } | null {
  if (typeof val !== "string") return typeof val === "number" ? { amount: val, side: null } : null;
  const m = val.trim().match(/^(.*?)\s*\(?\s*(dr|cr)\.?\s*\)?$/i);
  const amount = parseFlexibleNumber(m ? m[1] : val);
  return amount === null ? null : { amount, side: m ? (m[2][0].toUpperCase() as "D" | "C") : null };
}

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/i;
const REFERENCE = /^(?=(?:.*\d){4})[A-Z0-9]{6,}$/i;
const NOT_A_NAME = /^((UPI|NEFT|IMPS|RTGS)(\s*(DR|CR|IN|OUT|INW|INWARD|OUTWARD|TRF))?|DR|CR|P2[AMP]|TRF|TRANSFER|MB|IB|INB|INF|MMT|X+\d+)$/i;

export function parseBankNarration(raw: string, noisePatterns: string[] = DEFAULT_NOISE_PATTERNS): {
  cleanNarration: string;
  mode: string;
  counterparty: string;
  reference: string;
} {
  let clean = raw.replace(/\s+/g, " ").trim();
  for (const pat of noisePatterns) {
    try {
      clean = clean.replace(new RegExp(pat, "gi"), " ");
    } catch {
      // Not a valid pattern, so take it as the plain text it looks like
      clean = clean.split(pat).join(" ");
    }
  }
  clean = clean.replace(/\s+/g, " ").replace(/^[\s\-/*:]+|[\s\-/*:]+$/g, "");

  // Extract payment mode, ref, counterparty for standard Indian bank formats
  let mode = "OTHER";
  let reference = "";
  let counterparty = "";

  // Banks put the same parts in different orders, so tell each part by its shape:
  // UPI/4123../DR/SWIGGY/.., UPI-SWIGGY-SWIGGY@AXIS-UTIB0000100-4123.., NEFT CR-ICIC0000104-ACME CORP-..
  const transfer = raw.match(/\b(UPI|NEFT|IMPS|RTGS)\b/i);
  if (/^[^/*-]*\bCH(AR)?GE?S?\b/i.test(raw)) {
    mode = "CHARGES";
  } else if (transfer) {
    mode = transfer[1].toUpperCase();
    const text = raw.slice(transfer.index);
    const tokens = text.split(/[/*]/.test(text) ? /[/*]/ : "-").map((t) => t.trim().replace(/^-+|-+$/g, "").trim());
    for (const t of tokens.slice(1)) {
      if (!t || IFSC.test(t) || NOT_A_NAME.test(t) || t.includes("@")) continue;
      if (REFERENCE.test(t)) reference ||= t;
      else if (/[A-Z]{2}/i.test(t)) counterparty ||= t;
    }
  } else if (/\b(ATM|ATW|NWD|EAW|CWDR)\b/i.test(raw)) {
    mode = "ATM";
  } else if (/\bPOS\b|\bECOM\b|DEBIT CARD/i.test(raw)) {
    mode = "CARD";
  } else if (/\bCHQ\b|\bCHEQUE\b|\bCLG\b/i.test(raw)) {
    mode = "CHEQUE";
  } else if (/\bACH\b|\bNACH\b|\bECS\b/i.test(raw)) {
    mode = "NACH/ECS";
  } else if (/\bCASH\b/i.test(raw)) {
    mode = "CASH";
  }

  return { cleanNarration: clean, mode, counterparty, reference };
}

function formatIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Whole words only, so RENT does not match CURRENT. Longer keywords may run on: AMAZON also finds AMAZONPAY. */
function keywordTest(keyword: string): RegExp {
  const k = keyword.trim();
  const text = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![A-Z])${text}${k.length <= 5 ? "(?![A-Z])" : ""}`, "i");
}

const OPENING = /\b(opening bal(ance)?|balance b\/?f|brought forward|b\/f)\b/i;
const FOOTER = /statement summary|end of statement|computer generated|\b(grand |page |sub ?)?total\b|closing balance|carried forward|\bc\/f\b|^\*+ *\w/i;

/** Turns a downloaded statement into one tidy row per transaction. */
export function cleanBankStatement(params: {
  rows: CellScalar[][];
  mapping: BankColumnMapping;
  rules: CategoryRule[];
  noisePatterns?: string[];
  dayFirst?: boolean;
}): BankCleanResult {
  const { rows, mapping, noisePatterns = DEFAULT_NOISE_PATTERNS, dayFirst = true } = params;
  const rules = params.rules.filter((r) => r.keyword.trim() && r.ledger.trim()).map((r) => ({ ledger: r.ledger.trim(), test: keywordTest(r.keyword) }));
  const at = (row: CellScalar[], col: number | null) => (col === null ? null : (row[col] ?? null));

  interface Entry {
    rowNumber: number;
    date: string;
    narration: string;
    ref: string;
    debit: number;
    credit: number;
    balance: number | null;
    opening: boolean;
  }
  const entries: Entry[] = [];
  let ended = false;

  rows.forEach((row, idx) => {
    const filled = row.map((c) => String(c ?? "").trim()).filter(Boolean);
    if (!filled.length || filled.every((c) => /^[*\-=_.\s]+$/.test(c))) return;

    const rawDate = row[mapping.dateCol] ?? null;
    const narration = String(at(row, mapping.narrationCol) ?? "").replace(/\s+/g, " ").trim();
    const date = parseFlexibleDate(rawDate, dayFirst);
    const last = entries.at(-1);

    // Below the last transaction banks print totals and notes, where 45000 is an amount and not a date
    if (ended && (!date || typeof rawDate === "number" || !/[A-Z]/i.test(narration))) return;

    let debit = 0;
    let credit = 0;
    if (mapping.debitCol !== null || mapping.creditCol !== null) {
      debit = Math.abs(parseBankAmount(at(row, mapping.debitCol))?.amount ?? 0);
      credit = Math.abs(parseBankAmount(at(row, mapping.creditCol))?.amount ?? 0);
    } else {
      const amt = parseBankAmount(at(row, mapping.amountCol));
      if (amt) {
        const flag = String(at(row, mapping.drCrFlagCol) ?? "").trim().match(/^(d|dr|debit|c|cr|credit)\b/i)?.[1][0].toUpperCase() ?? amt.side;
        if (flag ? flag === "C" : amt.amount >= 0) credit = Math.abs(amt.amount);
        else debit = Math.abs(amt.amount);
      }
    }
    const bal = parseBankAmount(at(row, mapping.balanceCol));
    const balance = bal ? (bal.side === "D" ? -Math.abs(bal.amount) : bal.amount) : null;
    const noAmount = debit === 0 && credit === 0;

    if (OPENING.test(narration) && noAmount && !ended) {
      if (balance !== null) entries.push({ rowNumber: idx + 1, date: "", narration, ref: "", debit: 0, credit: 0, balance, opening: true });
      return;
    }
    if (!date) {
      if (filled.some((c) => FOOTER.test(c))) {
        ended = true;
        return;
      }
      if (noAmount) {
        // A long narration carried on to the next line
        if (narration && filled.length === 1 && last && !last.opening) last.narration += ` ${narration}`;
        return;
      }
      if (!narration) return;
    } else if (noAmount && FOOTER.test(narration)) return;

    // Some banks print the date only once for all of a day's transactions
    const dateText = date ? formatIsoDate(date) : String(rawDate ?? "").trim() || last?.date || "";
    entries.push({ rowNumber: idx + 1, date: dateText, narration, ref: String(at(row, mapping.referenceCol) ?? "").trim(), debit, credit, balance, opening: false });
  });

  // Statements run oldest first or newest first; check the running balance in the direction that fits
  const expectedFrom = (step: 1 | -1) =>
    entries.map((e, i) => {
      const before = entries[i - step];
      return before && before.balance !== null && e.balance !== null && !e.opening ? roundHalfUp(before.balance + e.credit - e.debit, 2) : null;
    });
  const isOff = (expected: number | null, e: Entry) => expected !== null && e.balance !== null && Math.abs(expected - e.balance) > 0.011;
  const countOff = (list: Array<number | null>) => list.filter((x, i) => isOff(x, entries[i])).length;
  const oldestFirst = expectedFrom(1);
  const newestFirst = expectedFrom(-1);
  const expected = countOff(newestFirst) < countOff(oldestFirst) ? newestFirst : oldestFirst;

  const seen = new Set<string>();
  const cleanedRows: CleanedBankRow[] = [];
  entries.forEach((e, i) => {
    if (e.opening) return;
    const parsed = parseBankNarration(e.narration, noisePatterns);
    // With the balance in the key, two equal payments on one day count as real when the balance moved in between
    const key = `${e.date}|${e.debit}|${e.credit}|${e.balance}|${e.ref}|${e.narration.toLowerCase()}`;
    const isDuplicate = seen.has(key);
    seen.add(key);

    cleanedRows.push({
      rowNumber: e.rowNumber,
      date: e.date,
      rawNarration: e.narration,
      cleanNarration: parsed.cleanNarration,
      mode: parsed.mode,
      counterparty: parsed.counterparty,
      reference: (/\d/.test(e.ref) && !/^0+$/.test(e.ref) ? e.ref : "") || parsed.reference,
      debit: e.debit,
      credit: e.credit,
      balance: e.balance,
      expectedBalance: expected[i],
      balanceMismatch: isOff(expected[i], e),
      isDuplicate,
      ledger: rules.find((rule) => rule.test.test(e.narration))?.ledger ?? "Uncategorised",
    });
  });

  return {
    rows: cleanedRows,
    totalDebit: roundHalfUp(cleanedRows.reduce((n, x) => n + x.debit, 0), 2),
    totalCredit: roundHalfUp(cleanedRows.reduce((n, x) => n + x.credit, 0), 2),
    balanceMismatchCount: cleanedRows.filter((x) => x.balanceMismatch).length,
    duplicateCount: cleanedRows.filter((x) => x.isDuplicate).length,
    uncategorisedCount: cleanedRows.filter((x) => x.ledger === "Uncategorised").length,
  };
}

/** The sheet the Excel to Tally tool reads: money out is a Payment, money in a Receipt, each against the bank ledger. */
export function bankToTallySheet(rows: CleanedBankRow[], bankLedger: string): { name: string; headers: string[]; rows: CellScalar[][]; moneyColumns: number[] } {
  const bank = bankLedger.trim() || "Bank Account";
  return {
    name: "Vouchers",
    headers: ["Date", "Voucher Type", "Voucher Number", "Ledger Name", "Debit", "Credit", "Narration"],
    rows: rows
      .filter((x) => x.debit !== x.credit)
      .flatMap((x, i) => {
        const out = x.debit > x.credit;
        const amount = roundHalfUp(Math.abs(x.debit - x.credit), 2);
        const start: CellScalar[] = [parseFlexibleDate(x.date), out ? "Payment" : "Receipt", `BANK-${String(i + 1).padStart(4, "0")}`];
        const other = x.ledger === "Uncategorised" ? "Suspense A/c" : x.ledger;
        return [
          [...start, out ? other : bank, amount, null, x.rawNarration],
          [...start, out ? bank : other, null, amount, x.rawNarration],
        ];
      }),
    moneyColumns: [4, 5],
  };
}
