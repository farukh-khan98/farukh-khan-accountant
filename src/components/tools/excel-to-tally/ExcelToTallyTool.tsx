"use client";

import { useMemo, useState } from "react";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import SelectField from "@/components/tools/fields/SelectField";
import { DownloadButton } from "@/components/tools/result/DownloadExcelButton";
import { type CellScalar, findHeaderRow } from "@/lib/tools/excel";
import { downloadXlsx, readRawSpreadsheetGrid, triggerBlobDownload } from "@/lib/tools/spreadsheetIo";
import {
  buildTallyLedgersXml,
  buildTallyXml,
  detectTallyColumns,
  guessLedgerGroups,
  parseTallyVouchers,
  TALLY_GROUPS,
  type TallyColumnMapping,
  type TallyVoucherType,
} from "@/lib/tools/tally";

const VOUCHER_TYPES: TallyVoucherType[] = ["Purchase", "Sales", "Payment", "Receipt", "Journal", "Contra", "Credit Note", "Debit Note"];
const IN_TALLY = "in-tally";

export default function ExcelToTallyTool() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [firstRowNumber, setFirstRowNumber] = useState(2);
  const [rows, setRows] = useState<CellScalar[][]>([]);
  const [mapping, setMapping] = useState<TallyColumnMapping>({
    dateCol: 0,
    voucherTypeCol: null,
    voucherNumberCol: 1,
    ledgerCol: 2,
    debitCol: 3,
    creditCol: 4,
    amountCol: null,
    narrationCol: 5,
  });

  const [companyName, setCompanyName] = useState("");
  const [defaultVchType, setDefaultVchType] = useState<TallyVoucherType>("Purchase");
  const [createMissingLedgers, setCreateMissingLedgers] = useState(false);
  /** the user's own choice of group, by ledger name in small letters */
  const [chosenGroups, setChosenGroups] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const sheets = (await readRawSpreadsheetGrid(file)).filter((x) => x.grid.length > 1);
      // The sheet with ledger names on it, else the first one
      const sheet = sheets.find((x) => x.grid[findHeaderRow(x.grid)].some((c) => /ledger|particular/i.test(String(c ?? "")))) ?? sheets[0];
      if (!sheet) {
        setError("This file has no voucher rows.");
        return;
      }
      const top = findHeaderRow(sheet.grid);
      const names = sheet.grid[top].map((c, i) => String(c ?? "").trim() || `Column ${i + 1}`);
      setFileName(file.name);
      setHeaders(names);
      setRows(sheet.grid.slice(top + 1));
      setFirstRowNumber(top + 2);
      setMapping(detectTallyColumns(names));
      setChosenGroups({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "This file could not be read.");
    }
  };

  const downloadTemplate = () =>
    downloadXlsx(
      [
        {
          name: "Vouchers",
          headers: ["Date", "Voucher Type", "Voucher Number", "Ledger Name", "Debit", "Credit", "Narration"],
          rows: [
            ["15-04-2026", "Purchase", "PUR-001", "Purchase @ 18%", 10000, 0, "Office Laptop"],
            ["15-04-2026", "Purchase", "PUR-001", "Input CGST", 900, 0, "Office Laptop"],
            ["15-04-2026", "Purchase", "PUR-001", "Input SGST", 900, 0, "Office Laptop"],
            ["15-04-2026", "Purchase", "PUR-001", "ABC Infotech Pvt Ltd", 0, 11800, "Office Laptop"],
            ["20-04-2026", "Payment", "PAY-001", "ABC Infotech Pvt Ltd", 11800, 0, "Paid by NEFT"],
            ["20-04-2026", "Payment", "PAY-001", "HDFC Bank", 0, 11800, "Paid by NEFT"],
          ],
          moneyColumns: [4, 5],
        },
      ],
      "tally-voucher-template.xlsx",
    );

  const parsed = useMemo(() => {
    if (!rows.length) return null;
    return parseTallyVouchers({ rows, mapping, defaultVoucherType: defaultVchType, firstRowNumber });
  }, [rows, mapping, defaultVchType, firstRowNumber]);

  const xmlPreview = useMemo(() => {
    if (!parsed || !parsed.vouchers.length) return "";
    return buildTallyXml({ companyName, vouchers: parsed.vouchers });
  }, [parsed, companyName]);

  const guessedGroups = useMemo(() => guessLedgerGroups(parsed?.vouchers ?? []), [parsed]);
  const groupOf = (ledger: string) => chosenGroups[ledger.toLowerCase()] ?? guessedGroups.get(ledger.toLowerCase()) ?? "Suspense A/c";
  const newLedgers = (parsed?.uniqueLedgers ?? []).map((name) => ({ name, group: groupOf(name) })).filter((l) => l.group !== IN_TALLY);

  const saveXml = (xml: string, name: string) => triggerBlobDownload(new Blob([xml], { type: "application/xml;charset=utf-8" }), name);

  return (
    <div className="flex flex-col gap-6">
      <div role="note" className="rounded-2xl border border-[#f59e0b]/40 bg-[#fef3c7]/70 px-5 py-3.5 text-sm text-[#92400e]">
        <strong>Try it on a copy first:</strong> Tally versions differ a little, so import this file into a <strong>backup or test company</strong> before your real books.
      </div>

      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h4 text-ink">1. Upload Your Vouchers</h2>
          <DownloadButton outline label="Download Sample Excel" onDownload={downloadTemplate} />
        </div>

        <FileDropzone
          label="Upload filled voucher Excel or CSV"
          accept=".xlsx,.csv"
          onFiles={handleFile}
          selectedNames={fileName ? [`${fileName} (${rows.length} rows)`] : []}
        />

        {error ? (
          <p role="alert" className="mt-3 text-sm text-[#f83434]">
            {error}
          </p>
        ) : null}

        {headers.length > 0 ? (
          <div className="mt-6 flex flex-col gap-5 border-t border-[#eceef2] pt-5">
            <h3 className="text-h4 text-ink">2. Check Columns</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["dateCol", "Date *", true],
                  ["voucherNumberCol", "Voucher No *", true],
                  ["ledgerCol", "Ledger Name *", true],
                  ["voucherTypeCol", "Voucher Type", false],
                  ["debitCol", "Debit Amount", false],
                  ["creditCol", "Credit Amount", false],
                  ["amountCol", "Amount (one column for both)", false],
                  ["drCrCol", "Dr / Cr Column", false],
                  ["narrationCol", "Narration", false],
                ] as const
              ).map(([key, label, req]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted">{label}</label>
                  <select
                    value={String(mapping[key] ?? "")}
                    onChange={(e) => {
                      const val = e.target.value === "" ? null : Number(e.target.value);
                      setMapping((prev) => ({ ...prev, [key]: req ? (val ?? 0) : val }));
                    }}
                    className="h-10 rounded-xl border border-[#e6e6e6] bg-white px-2.5 text-xs"
                  >
                    {!req ? <option value="">(None)</option> : null}
                    {headers.map((h, i) => (
                      <option key={`${h}-${i}`} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tally-company" className="text-sm font-medium text-ink-black">
                  Company Name in Tally (optional)
                </label>
                <input
                  id="tally-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Blank = the company open in Tally"
                  className="h-12 rounded-2xl border border-[#e6e6e6] px-4 text-sm outline-none focus:border-brand"
                />
              </div>
              <SelectField
                label="Voucher Type (when the sheet has none)"
                value={defaultVchType}
                onChange={(v) => setDefaultVchType(v as TallyVoucherType)}
                options={VOUCHER_TYPES.map((v) => ({ value: v, label: v }))}
              />
            </div>
          </div>
        ) : null}
      </div>

      {parsed ? (
        <div className="flex flex-col gap-5 rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-7">
          <div>
            <h3 className="text-h4 text-ink">3. Check and Download</h3>
            <p className="text-sm text-muted">
              {parsed.vouchers.length} voucher(s) ready · {parsed.uniqueLedgers.length} ledger(s)
              {parsed.skippedCount ? ` · ${parsed.skippedCount} voucher(s) left out` : ""}
            </p>
          </div>

          {parsed.issues.length > 0 ? (
            <div role="alert" className="rounded-2xl border border-[#f83434]/40 bg-[#fee2e2]/50 p-4 text-sm text-[#b91c1c]">
              <strong>These vouchers are left out of the Tally file. Fix them in your sheet and upload it again:</strong>
              <ul className="mt-2 max-h-[260px] list-disc overflow-auto pl-5 text-sm">
                {parsed.issues.slice(0, 100).map((iss, idx) => (
                  <li key={`${iss.voucherNumber}-${idx}`}>
                    Voucher {iss.voucherNumber}: {iss.message}
                  </li>
                ))}
              </ul>
              {parsed.issues.length > 100 ? <p className="mt-2">And {parsed.issues.length - 100} more.</p> : null}
            </div>
          ) : parsed.vouchers.length ? (
            <div className="rounded-2xl bg-[#e6f7ef] px-4 py-3 text-sm font-medium text-[#00703d]">Debit and credit are equal in every voucher.</div>
          ) : (
            <p className="text-sm text-muted">No vouchers could be read. Check the columns chosen above.</p>
          )}

          {parsed.vouchers.length ? (
            <div className="rounded-2xl bg-[#f8f9fc] p-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-black">
                <input
                  type="checkbox"
                  checked={createMissingLedgers}
                  onChange={(e) => setCreateMissingLedgers(e.target.checked)}
                />
                <span>Some of these ledgers are not in my Tally yet</span>
              </label>
              {createMissingLedgers ? (
                <div className="mt-3 flex flex-col gap-3">
                  <p className="text-sm text-muted">
                    Check the group of each new ledger, or mark it as already in Tally. Import this ledger file before the voucher file.
                  </p>
                  <ul className="flex max-h-[320px] flex-col gap-2 overflow-auto">
                    {parsed.uniqueLedgers.map((name) => (
                      <li key={name} className="flex flex-col gap-1 rounded-xl bg-white px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                        <span className="min-w-0 break-words">{name}</span>
                        <select
                          aria-label={`Group for ${name}`}
                          value={groupOf(name)}
                          onChange={(e) => setChosenGroups((prev) => ({ ...prev, [name.toLowerCase()]: e.target.value }))}
                          className="h-10 rounded-xl border border-[#e6e6e6] bg-white px-2.5 text-sm sm:w-56"
                        >
                          <option value={IN_TALLY}>Already in Tally</option>
                          {TALLY_GROUPS.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </li>
                    ))}
                  </ul>
                  <DownloadButton
                    outline
                    label={`Download Ledger File (${newLedgers.length})`}
                    disabled={!newLedgers.length}
                    onDownload={() => saveXml(buildTallyLedgersXml(companyName, newLedgers), "tally-ledgers.xml")}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <DownloadButton
            label={`Download Tally File (${parsed.vouchers.length} vouchers)`}
            disabled={!xmlPreview}
            onDownload={() => saveXml(xmlPreview, "tally-vouchers.xml")}
          />
          {xmlPreview ? (
            <p className="text-sm text-muted">
              In TallyPrime press Alt+O (Import), choose Transactions, and pick this file. In Tally.ERP 9 use Import of Data, then Vouchers.
            </p>
          ) : null}

          {xmlPreview ? (
            <details className="rounded-2xl bg-[#f8f9fc] p-4">
              <summary className="cursor-pointer text-sm font-medium text-ink-black">See the file’s contents</summary>
              <pre className="mt-3 max-h-[320px] overflow-auto rounded-xl bg-[#111] p-4 text-xs text-white">
                {xmlPreview.slice(0, 8000)}
                {xmlPreview.length > 8000 ? "\n... (the downloaded file has the rest)" : ""}
              </pre>
            </details>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
