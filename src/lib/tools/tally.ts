import { type CellScalar, parseFlexibleDate, parseFlexibleNumber } from "./excel";
import { roundHalfUp } from "./money";

export type TallyVoucherType = "Sales" | "Purchase" | "Receipt" | "Payment" | "Journal" | "Contra";

export interface TallyColumnMapping {
  dateCol: number;
  voucherTypeCol: number | null;
  voucherNumberCol: number;
  ledgerCol: number;
  debitCol: number | null;
  creditCol: number | null;
  amountCol: number | null;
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
  uniqueLedgers: string[];
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normaliseVoucherType(raw: string, fallback: TallyVoucherType): TallyVoucherType {
  const v = raw.trim().toLowerCase();
  if (v.startsWith("sal")) return "Sales";
  if (v.startsWith("pur")) return "Purchase";
  if (v.startsWith("rec")) return "Receipt";
  if (v.startsWith("pay")) return "Payment";
  if (v.startsWith("jou")) return "Journal";
  if (v.startsWith("con")) return "Contra";
  return fallback;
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
}): TallyParseResult {
  const { rows, mapping, defaultVoucherType } = params;
  const issues: TallyValidationIssue[] = [];
  const voucherMap = new Map<string, { group: TallyVoucherGroup; rowNumbers: number[] }>();
  const ledgerSet = new Set<string>();

  rows.forEach((row, idx) => {
    const rowNo = idx + 2; // 1-indexed with header
    const vNo = String(row[mapping.voucherNumberCol] ?? "").trim();
    const ledgerName = String(row[mapping.ledgerCol] ?? "").trim();
    const dateStr = formatTallyDate(row[mapping.dateCol]);
    const vTypeRaw = mapping.voucherTypeCol !== null ? String(row[mapping.voucherTypeCol] ?? "") : "";
    const vType = normaliseVoucherType(vTypeRaw, defaultVoucherType);
    const narration = mapping.narrationCol !== null ? String(row[mapping.narrationCol] ?? "").trim() : "";

    if (!vNo && !ledgerName) return;

    if (!vNo) {
      issues.push({ voucherNumber: `(Row ${rowNo})`, rowNumbers: [rowNo], message: "Missing voucher number." });
      return;
    }
    if (!ledgerName) {
      issues.push({ voucherNumber: vNo, rowNumbers: [rowNo], message: `Row ${rowNo}: Missing ledger name.` });
      return;
    }
    if (!dateStr) {
      issues.push({ voucherNumber: vNo, rowNumbers: [rowNo], message: `Row ${rowNo}: Invalid or missing date.` });
      return;
    }

    let debitAmt = 0;
    let creditAmt = 0;
    if (mapping.debitCol !== null || mapping.creditCol !== null) {
      const d = mapping.debitCol !== null ? parseFlexibleNumber(row[mapping.debitCol]) : null;
      const c = mapping.creditCol !== null ? parseFlexibleNumber(row[mapping.creditCol]) : null;
      if ((d !== null && d < 0) || (c !== null && c < 0)) {
        issues.push({ voucherNumber: vNo, rowNumbers: [rowNo], message: `Row ${rowNo}: Negative amounts are not allowed in Dr/Cr columns.` });
        return;
      }
      debitAmt = d ?? 0;
      creditAmt = c ?? 0;
    } else if (mapping.amountCol !== null) {
      const amt = parseFlexibleNumber(row[mapping.amountCol]);
      if (amt !== null) {
        if (amt < 0) debitAmt = Math.abs(amt);
        else creditAmt = Math.abs(amt);
      }
    }

    if (debitAmt === 0 && creditAmt === 0) {
      issues.push({ voucherNumber: vNo, rowNumbers: [rowNo], message: `Row ${rowNo}: Both Debit and Credit are zero.` });
      return;
    }

    ledgerSet.add(ledgerName);
    const key = `${vType}::${vNo}`;
    let existing = voucherMap.get(key);
    if (!existing) {
      existing = {
        group: {
          voucherType: vType,
          voucherNumber: vNo,
          dateYyyymmdd: dateStr,
          narration,
          entries: [],
          debitTotal: 0,
          creditTotal: 0,
        },
        rowNumbers: [],
      };
      voucherMap.set(key, existing);
    } else if (existing.group.dateYyyymmdd !== dateStr) {
      issues.push({
        voucherNumber: vNo,
        rowNumbers: [rowNo],
        message: `Duplicate voucher number '${vNo}' appears with different dates (${existing.group.dateYyyymmdd} vs ${dateStr}).`,
      });
    }

    if (debitAmt > 0) {
      existing.group.entries.push({ ledgerName, isDebit: true, amount: roundHalfUp(debitAmt, 2) });
      existing.group.debitTotal = roundHalfUp(existing.group.debitTotal + debitAmt, 2);
    }
    if (creditAmt > 0) {
      existing.group.entries.push({ ledgerName, isDebit: false, amount: roundHalfUp(creditAmt, 2) });
      existing.group.creditTotal = roundHalfUp(existing.group.creditTotal + creditAmt, 2);
    }
    if (!existing.group.narration && narration) existing.group.narration = narration;
    existing.rowNumbers.push(rowNo);
  });

  const vouchers: TallyVoucherGroup[] = [];
  for (const { group, rowNumbers } of voucherMap.values()) {
    if (Math.abs(group.debitTotal - group.creditTotal) > 0.01) {
      issues.push({
        voucherNumber: group.voucherNumber,
        rowNumbers,
        message: `Unbalanced voucher: Debit ${group.debitTotal.toFixed(2)} != Credit ${group.creditTotal.toFixed(2)}.`,
      });
    }
    vouchers.push(group);
  }

  return {
    vouchers,
    issues,
    uniqueLedgers: Array.from(ledgerSet).sort(),
  };
}

export function buildTallyXml(params: {
  companyName: string;
  vouchers: TallyVoucherGroup[];
  createMissingLedgers?: boolean;
  existingLedgers?: string[];
  defaultLedgerParent?: string;
}): string {
  const company = escapeXml(params.companyName.trim() || "Test Company");
  const existingSet = new Set((params.existingLedgers ?? []).map((l) => l.trim().toLowerCase()));
  const parentGroup = escapeXml(params.defaultLedgerParent?.trim() || "Sundry Creditors");

  const ledgerMasters: string[] = [];
  if (params.createMissingLedgers) {
    const seen = new Set<string>();
    for (const v of params.vouchers) {
      for (const e of v.entries) {
        const lower = e.ledgerName.trim().toLowerCase();
        if (!existingSet.has(lower) && !seen.has(lower)) {
          seen.add(lower);
          const lname = escapeXml(e.ledgerName.trim());
          ledgerMasters.push(
            `        <TALLYMESSAGE xmlns:UDF="TallyUDF">`,
            `          <LEDGER NAME="${lname}" ACTION="Create">`,
            `            <NAME.LIST><NAME>${lname}</NAME></NAME.LIST>`,
            `            <PARENT>${parentGroup}</PARENT>`,
            `          </LEDGER>`,
            `        </TALLYMESSAGE>`,
          );
        }
      }
    }
  }

  const voucherMessages: string[] = [];
  for (const v of params.vouchers) {
    const vType = escapeXml(v.voucherType);
    const vNum = escapeXml(v.voucherNumber);
    const narr = escapeXml(v.narration);

    voucherMessages.push(
      `        <TALLYMESSAGE xmlns:UDF="TallyUDF">`,
      `          <VOUCHER VCHTYPE="${vType}" ACTION="Create">`,
      `            <DATE>${v.dateYyyymmdd}</DATE>`,
      `            <VOUCHERTYPENAME>${vType}</VOUCHERTYPENAME>`,
      `            <VOUCHERNUMBER>${vNum}</VOUCHERNUMBER>`,
      `            <NARRATION>${narr}</NARRATION>`,
    );

    for (const entry of v.entries) {
      const lname = escapeXml(entry.ledgerName);
      // Tally sign convention: Debit = negative with ISDEEMEDPOSITIVE=Yes; Credit = positive with ISDEEMEDPOSITIVE=No
      const signedAmount = entry.isDebit ? -Math.abs(entry.amount) : Math.abs(entry.amount);
      voucherMessages.push(
        `            <ALLLEDGERENTRIES.LIST>`,
        `              <LEDGERNAME>${lname}</LEDGERNAME>`,
        `              <ISDEEMEDPOSITIVE>${entry.isDebit ? "Yes" : "No"}</ISDEEMEDPOSITIVE>`,
        `              <AMOUNT>${signedAmount.toFixed(2)}</AMOUNT>`,
        `            </ALLLEDGERENTRIES.LIST>`,
      );
    }

    voucherMessages.push(`          </VOUCHER>`, `        </TALLYMESSAGE>`);
  }

  return [
    `<ENVELOPE>`,
    `  <HEADER>`,
    `    <TALLYREQUEST>Import Data</TALLYREQUEST>`,
    `  </HEADER>`,
    `  <BODY>`,
    `    <IMPORTDATA>`,
    `      <REQUESTDESC>`,
    `        <REPORTNAME>Vouchers</REPORTNAME>`,
    `        <STATICVARIABLES>`,
    `          <SVCURRENTCOMPANY>${company}</SVCURRENTCOMPANY>`,
    `        </STATICVARIABLES>`,
    `      </REQUESTDESC>`,
    `      <REQUESTDATA>`,
    ...ledgerMasters,
    ...voucherMessages,
    `      </REQUESTDATA>`,
    `    </IMPORTDATA>`,
    `  </BODY>`,
    `</ENVELOPE>`,
  ].join("\n");
}
