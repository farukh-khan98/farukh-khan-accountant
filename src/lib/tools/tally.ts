import { type CellScalar, findColumn, parseFlexibleDate, parseFlexibleNumber } from "./excel";
import { roundHalfUp } from "./money";

export type TallyVoucherType = "Sales" | "Purchase" | "Receipt" | "Payment" | "Journal" | "Contra" | "Credit Note" | "Debit Note";

export interface TallyColumnMapping {
  dateCol: number;
  voucherTypeCol: number | null;
  voucherNumberCol: number;
  ledgerCol: number;
  debitCol: number | null;
  creditCol: number | null;
  amountCol: number | null;
  /** says Dr or Cr for the amount column */
  drCrCol?: number | null;
  narrationCol: number | null;
}

export interface TallyLineItem {
  ledgerName: string;
  isDebit: boolean;
  amount: number;
}

export interface TallyVoucherGroup {
  voucherType: TallyVoucherType;
  voucherNumber: string;
  dateYyyymmdd: string;
  narration: string;
  entries: TallyLineItem[];
  debitTotal: number;
  creditTotal: number;
}

export interface TallyValidationIssue {
  voucherNumber: string;
  rowNumbers: number[];
  message: string;
}

export interface TallyParseResult {
  vouchers: TallyVoucherGroup[];
  issues: TallyValidationIssue[];
  /** vouchers with a problem; they are kept out of `vouchers` so a half-read entry never reaches Tally */
  skippedCount: number;
  uniqueLedgers: string[];
}

export function detectTallyColumns(headers: string[]): TallyColumnMapping {
  const find = (patterns: RegExp[], skip?: RegExp) => findColumn(headers, patterns, skip);
  const eitherSide = /\b(dr|debit) ?[/|-] ?(cr|credit)\b|\b(cr|credit) ?[/|-] ?(dr|debit)\b/;
  const debitCol = find([/\bdebit/, /\bdr\b/], eitherSide);
  const creditCol = find([/\bcredit/, /\bcr\b/], new RegExp(`note|${eitherSide.source}`));
  const split = debitCol !== null || creditCol !== null;
  return {
    dateCol: find([/^(voucher|vch) ?date/, /^date/, /date/], /due|ref/) ?? 0,
    voucherTypeCol: find([/(voucher|vch)\.? ?type/, /^type$/, /type/], /ledger|group|account|gst/),
    voucherNumberCol: find([/(voucher|vch)\.? ?(no|num|#)/, /(invoice|inv|bill|entry|doc\w*)\.? ?(no|num|#)/, /^(voucher|vch|no\.?|number)$/], /date|type/) ?? Math.min(1, headers.length - 1),
    ledgerCol: find([/ledger/, /particular/, /account|party/], /group|\bno\b|number|type|gst/) ?? Math.min(2, headers.length - 1),
    debitCol,
    creditCol,
    amountCol: split ? null : find([/amount|\bamt\b/]),
    drCrCol: split ? null : find([eitherSide]),
    narrationCol: find([/narration/, /remark|description/, /\bnotes?\b|details/]),
  };
}

export function escapeXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "") // not allowed in XML at all
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Null when the text is not a voucher type this tool can write, such as a stock or order voucher. */
function readVoucherType(raw: string, fallback: TallyVoucherType): TallyVoucherType | null {
  const v = raw.trim().toLowerCase();
  if (!v) return fallback;
  if (/credit note|^c\.?n\.?$/.test(v)) return "Credit Note";
  if (/debit note|^d\.?n\.?$/.test(v)) return "Debit Note";
  if (/\bnote\b|order|return|memo|stock/.test(v)) return null;
  if (/\bsales?\b/.test(v)) return "Sales";
  if (/\bpur(chases?)?\b/.test(v)) return "Purchase";
  if (/\b(receipts?|rcpt|rct)\b/.test(v)) return "Receipt";
  if (/\b(payments?|pymt|pmt)\b/.test(v)) return "Payment";
  if (/\b(journals?|jrnl|jv)\b/.test(v)) return "Journal";
  if (/\bcontra\b/.test(v)) return "Contra";
  return null;
}

export function formatTallyDate(val: CellScalar): string | null {
  const d = parseFlexibleDate(val, true);
  if (!d) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

export function parseTallyVouchers(params: {
  rows: CellScalar[][];
  mapping: TallyColumnMapping;
  defaultVoucherType: TallyVoucherType;
  /** row number in the file of the first data row, so messages point at the right line */
  firstRowNumber?: number;
}): TallyParseResult {
  const { rows, mapping, defaultVoucherType, firstRowNumber = 2 } = params;
  const issues: TallyValidationIssue[] = [];
  const voucherMap = new Map<string, { group: TallyVoucherGroup; rowNumbers: number[]; bad: boolean }>();
  const text = (row: CellScalar[], col: number | null | undefined) => (col === null || col === undefined ? "" : String(row[col] ?? "").trim());
  let last: { vNo: string; type: string; date: CellScalar } | null = null;

  rows.forEach((row, idx) => {
    const rowNo = firstRowNumber + idx;
    const ledgerName = text(row, mapping.ledgerCol).replace(/\s+/g, " ");
    let vNo = text(row, mapping.voucherNumberCol);
    let typeRaw = text(row, mapping.voucherTypeCol);
    let date: CellScalar = row[mapping.dateCol] ?? null;
    const noDate = String(date ?? "").trim() === "";

    if (!vNo && !ledgerName) return;
    if (!vNo && row.some((c) => /^(grand |sub ?)?totals?\b/i.test(String(c ?? "").trim()))) return;

    // Many sheets write the date and voucher number only on a voucher's first line
    if (last && noDate && (!vNo || vNo === last.vNo)) {
      vNo = last.vNo;
      date = last.date;
      typeRaw ||= last.type;
    }
    if (!vNo) {
      issues.push({ voucherNumber: "(no number)", rowNumbers: [rowNo], message: `Row ${rowNo}: Voucher number is missing.` });
      last = null;
      return;
    }
    last = { vNo, type: typeRaw, date };

    const dateStr = formatTallyDate(date);
    const vType = readVoucherType(typeRaw, defaultVoucherType);
    // Voucher numbers start again every April, so the same number in another year is another voucher
    const fy = dateStr ? Number(dateStr.slice(0, 4)) - (Number(dateStr.slice(4, 6)) < 4 ? 1 : 0) : "";
    // A row that cannot be read spoils the voucher it belongs to, whichever year or type that is
    const key = `${vType ?? typeRaw}::${vNo}::${fy}`;
    let voucher = voucherMap.get(key);
    if (!voucher && !dateStr) voucher = [...voucherMap.values()].findLast((v) => v.group.voucherNumber === vNo && v.group.voucherType === vType);
    if (!voucher) {
      voucher = {
        group: { voucherType: vType ?? defaultVoucherType, voucherNumber: vNo, dateYyyymmdd: dateStr ?? "", narration: "", entries: [], debitTotal: 0, creditTotal: 0 },
        rowNumbers: [],
        bad: false,
      };
      voucherMap.set(key, voucher);
    }
    const { group, rowNumbers } = voucher;
    rowNumbers.push(rowNo);
    const problem = (message: string) => {
      voucher.bad = true;
      issues.push({ voucherNumber: vNo, rowNumbers: [rowNo], message: `Row ${rowNo}: ${message}` });
    };

    if (!vType) return problem(`Voucher type "${typeRaw}" is not supported.`);
    if (!ledgerName) return problem("Ledger name is missing.");
    if (!dateStr) return problem(noDate ? "Date is missing." : `"${String(date)}" is not a date this tool can read. Use DD-MM-YYYY.`);
    if (group.dateYyyymmdd !== dateStr) return problem("This voucher number is already used on another date.");

    let debit = 0;
    let credit = 0;
    if (mapping.debitCol !== null || mapping.creditCol !== null) {
      for (const col of [mapping.debitCol, mapping.creditCol]) {
        const cell = text(row, col);
        if (/\d/.test(cell) && parseFlexibleNumber(cell) === null) return problem(`"${cell}" is not an amount.`);
      }
      debit = mapping.debitCol !== null ? (parseFlexibleNumber(row[mapping.debitCol]) ?? 0) : 0;
      credit = mapping.creditCol !== null ? (parseFlexibleNumber(row[mapping.creditCol]) ?? 0) : 0;
      if (debit < 0 || credit < 0) return problem("Debit and credit amounts cannot be negative.");
    } else if (mapping.amountCol !== null) {
      const amount = parseFlexibleNumber(row[mapping.amountCol]) ?? 0;
      const side = text(row, mapping.drCrCol).toUpperCase();
      if (side ? side.startsWith("D") : amount < 0) debit = Math.abs(amount);
      else credit = Math.abs(amount);
    }
    if (debit === 0 && credit === 0) return problem("There is no debit or credit amount.");

    if (debit > 0) group.entries.push({ ledgerName, isDebit: true, amount: roundHalfUp(debit, 2) });
    if (credit > 0) group.entries.push({ ledgerName, isDebit: false, amount: roundHalfUp(credit, 2) });
    group.debitTotal = roundHalfUp(group.debitTotal + roundHalfUp(debit, 2), 2);
    group.creditTotal = roundHalfUp(group.creditTotal + roundHalfUp(credit, 2), 2);
    group.narration ||= text(row, mapping.narrationCol);
  });

  const all = [...voucherMap.values()];
  for (const v of all) {
    if (v.bad || v.group.debitTotal === v.group.creditTotal) continue;
    v.bad = true;
    issues.push({
      voucherNumber: v.group.voucherNumber,
      rowNumbers: v.rowNumbers,
      message: `Debit ${v.group.debitTotal.toFixed(2)} and credit ${v.group.creditTotal.toFixed(2)} are not equal.`,
    });
  }
  const vouchers = all.filter((v) => !v.bad).map((v) => v.group);
  const ledgers = new Map(vouchers.flatMap((v) => v.entries.map((e) => [e.ledgerName.toLowerCase(), e.ledgerName] as const)));
  return { vouchers, issues, skippedCount: all.length - vouchers.length, uniqueLedgers: [...ledgers.values()].sort((x, y) => x.localeCompare(y)) };
}

/** Tally's own group names, for creating ledgers. */
export const TALLY_GROUPS = [
  "Sundry Creditors",
  "Sundry Debtors",
  "Purchase Accounts",
  "Sales Accounts",
  "Duties & Taxes",
  "Bank Accounts",
  "Cash-in-Hand",
  "Direct Expenses",
  "Indirect Expenses",
  "Direct Incomes",
  "Indirect Incomes",
  "Fixed Assets",
  "Loans (Liability)",
  "Capital Account",
  "Current Assets",
  "Current Liabilities",
  "Suspense A/c",
];

/** A first guess at each ledger's group, from its name and then from the side it is on; the user can change it. */
export function guessLedgerGroups(vouchers: TallyVoucherGroup[]): Map<string, string> {
  const byName: Array<[RegExp, string]> = [
    [/suspense/i, "Suspense A/c"],
    [/\b([cs]gst|utgst|igst|gst|cess|tds|tcs)\b/i, "Duties & Taxes"],
    [/(interest|commission|discount|rent|dividend).*(received|income)/i, "Indirect Incomes"],
    [/\b(charges?|expenses?|salary|salaries|wages|rent|discount|round(ed|ing)?( off)?|interest|commission|fees?|telephone|internet|electricity|insurance|welfare|stationery|travelling|repairs?)\b/i, "Indirect Expenses"],
    [/\b(freight|cartage|carriage)\b/i, "Direct Expenses"],
    [/\bpurchases?\b/i, "Purchase Accounts"],
    [/\bsales?\b/i, "Sales Accounts"],
    [/\b(petty )?cash\b/i, "Cash-in-Hand"],
    [/\bloan\b/i, "Loans (Liability)"],
    [/\bcapital\b|drawings/i, "Capital Account"],
    [/\bbank\b|^(hdfc|icici|sbi|axis|kotak|pnb|bob|canara|idfc|yes)\b.*(a\/c|account|\d{3})/i, "Bank Accounts"],
  ];
  const groups = new Map<string, string>();
  for (const v of vouchers) {
    for (const e of v.entries) {
      const key = e.ledgerName.toLowerCase();
      if (groups.has(key)) continue;
      const customer = v.voucherType === "Sales" || v.voucherType === "Receipt" || v.voucherType === "Credit Note";
      const supplier = v.voucherType === "Purchase" || v.voucherType === "Payment" || v.voucherType === "Debit Note";
      groups.set(key, byName.find(([re]) => re.test(e.ledgerName))?.[1] ?? (customer ? "Sundry Debtors" : supplier ? "Sundry Creditors" : "Suspense A/c"));
    }
  }
  return groups;
}

const envelope = (report: string, companyName: string, messages: string[]) =>
  [
    `<ENVELOPE>`,
    `  <HEADER>`,
    `    <TALLYREQUEST>Import Data</TALLYREQUEST>`,
    `  </HEADER>`,
    `  <BODY>`,
    `    <IMPORTDATA>`,
    `      <REQUESTDESC>`,
    `        <REPORTNAME>${report}</REPORTNAME>`,
    // Without a name Tally imports into the company that is open
    ...(companyName.trim()
      ? [`        <STATICVARIABLES>`, `          <SVCURRENTCOMPANY>${escapeXml(companyName.trim())}</SVCURRENTCOMPANY>`, `        </STATICVARIABLES>`]
      : []),
    `      </REQUESTDESC>`,
    `      <REQUESTDATA>`,
    ...messages,
    `      </REQUESTDATA>`,
    `    </IMPORTDATA>`,
    `  </BODY>`,
    `</ENVELOPE>`,
  ].join("\n");

/** Ledgers to import first, under Import > Masters. */
export function buildTallyLedgersXml(companyName: string, ledgers: Array<{ name: string; group: string }>): string {
  return envelope(
    "All Masters",
    companyName,
    ledgers.flatMap(({ name, group }) => [
      `        <TALLYMESSAGE xmlns:UDF="TallyUDF">`,
      `          <LEDGER NAME="${escapeXml(name)}" ACTION="Create">`,
      `            <NAME.LIST><NAME>${escapeXml(name)}</NAME></NAME.LIST>`,
      `            <PARENT>${escapeXml(group)}</PARENT>`,
      `          </LEDGER>`,
      `        </TALLYMESSAGE>`,
    ]),
  );
}

/** The customer or supplier of the voucher: the largest amount on the party's side. */
function partyOf(v: TallyVoucherGroup): string | null {
  const debitSide = v.voucherType === "Sales" || v.voucherType === "Debit Note";
  if (!debitSide && v.voucherType !== "Purchase" && v.voucherType !== "Credit Note") return null;
  const side = v.entries.filter((e) => e.isDebit === debitSide);
  return side.length ? side.reduce((a, b) => (b.amount > a.amount ? b : a)).ledgerName : null;
}

/** Vouchers, for Import > Transactions (called Vouchers in Tally.ERP 9). */
export function buildTallyXml(params: { companyName: string; vouchers: TallyVoucherGroup[] }): string {
  const messages: string[] = [];
  for (const v of params.vouchers) {
    const party = partyOf(v);
    messages.push(
      `        <TALLYMESSAGE xmlns:UDF="TallyUDF">`,
      `          <VOUCHER VCHTYPE="${v.voucherType}" ACTION="Create" OBJVIEW="Accounting Voucher View">`,
      `            <DATE>${v.dateYyyymmdd}</DATE>`,
      `            <NARRATION>${escapeXml(v.narration)}</NARRATION>`,
      `            <VOUCHERTYPENAME>${v.voucherType}</VOUCHERTYPENAME>`,
      `            <VOUCHERNUMBER>${escapeXml(v.voucherNumber)}</VOUCHERNUMBER>`,
      ...(party ? [`            <PARTYLEDGERNAME>${escapeXml(party)}</PARTYLEDGERNAME>`] : []),
      `            <PERSISTEDVIEW>Accounting Voucher View</PERSISTEDVIEW>`,
    );
    for (const e of v.entries) {
      // Tally's signs: a debit is negative with ISDEEMEDPOSITIVE Yes, a credit is positive with No
      messages.push(
        `            <ALLLEDGERENTRIES.LIST>`,
        `              <LEDGERNAME>${escapeXml(e.ledgerName)}</LEDGERNAME>`,
        `              <ISDEEMEDPOSITIVE>${e.isDebit ? "Yes" : "No"}</ISDEEMEDPOSITIVE>`,
        `              <AMOUNT>${(e.isDebit ? -e.amount : e.amount).toFixed(2)}</AMOUNT>`,
        `            </ALLLEDGERENTRIES.LIST>`,
      );
    }
    messages.push(`          </VOUCHER>`, `        </TALLYMESSAGE>`);
  }
  return envelope("Vouchers", params.companyName, messages);
}
