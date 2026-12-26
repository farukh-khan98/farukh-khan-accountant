"use client";

import { useMemo, useState } from "react";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import DataTable, { type DataTableColumn } from "@/components/tools/result/DataTable";
import DownloadExcelButton, { DownloadButton } from "@/components/tools/result/DownloadExcelButton";
import SavedInputsBar from "@/components/tools/shell/SavedInputsBar";
import {
  bankToTallySheet,
  cleanBankStatement,
  DEFAULT_CATEGORY_RULES,
  DEFAULT_NOISE_PATTERNS,
  detectBankColumns,
  detectBankHeaderRow,
  type BankColumnMapping,
  type CategoryRule,
  type CleanedBankRow,
} from "@/lib/tools/bank";
import { formatDmy } from "@/lib/tools/dateInput";
import { type CellScalar, parseFlexibleDate } from "@/lib/tools/excel";
import { formatINR } from "@/lib/tools/money";
import { downloadCsv, downloadXlsx, readRawSpreadsheetGrid } from "@/lib/tools/spreadsheetIo";
import { hasLocalKey, readLocalJson, removeLocalKey, writeLocalJson } from "@/lib/tools/storage";

const RULES_STORAGE_KEY = "fk_bank_rules_v1";

export default function BankCleanerTool() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<CellScalar[][]>([]);
  const [mapping, setMapping] = useState<BankColumnMapping>({
    dateCol: 0,
    narrationCol: 1,
    debitCol: 2,
    creditCol: 3,
    amountCol: null,
    drCrFlagCol: null,
    balanceCol: 4,
    referenceCol: null,
  });
  const [dayFirst, setDayFirst] = useState(true);
  const [rules, setRules] = useState<CategoryRule[]>(() => readLocalJson(RULES_STORAGE_KEY, DEFAULT_CATEGORY_RULES));
  const [noiseText, setNoiseText] = useState(DEFAULT_NOISE_PATTERNS.join("\n"));
  const [hasSaved, setHasSaved] = useState(() => hasLocalKey(RULES_STORAGE_KEY));
  const [bankLedger, setBankLedger] = useState("Bank Account");
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const sheets = await readRawSpreadsheetGrid(file);
      const first = sheets.find((s) => s.grid.length > 1) ?? sheets[0];
      if (!first || first.grid.length < 2) {
        setError("No transactions were found in this file.");
        return;
      }
      const hIdx = detectBankHeaderRow(first.grid);
      const hdrs = first.grid[hIdx].map((c, idx) => String(c ?? "").trim() || `Col ${idx + 1}`);
      setFileName(file.name);
      setHeaders(hdrs);
      setRawRows(first.grid.slice(hIdx + 1));
      setMapping(detectBankColumns(hdrs));
    } catch (err) {
      setError(err instanceof Error ? err.message : "This bank statement could not be read.");
    }
  };

  const noisePatterns = useMemo(
    () =>
      noiseText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    [noiseText],
  );

  const cleaned = useMemo(() => {
    if (!rawRows.length) return null;
    return cleanBankStatement({
      rows: rawRows,
      mapping,
      rules,
      noisePatterns,
      dayFirst,
    });
  }, [rawRows, mapping, rules, noisePatterns, dayFirst]);

  const exportRows = (res: NonNullable<typeof cleaned>) => ({
    headers: [
      "Date",
      "Mode",
      "Paid To / Received From",
      "Reference",
      "Narration",
      "Debit",
      "Credit",
      "Balance",
      "Ledger",
      "Check",
      "Original Narration",
    ],
    rows: res.rows.map((r) => [
      parseFlexibleDate(r.date) ?? r.date,
      r.mode,
      r.counterparty,
      r.reference,
      r.cleanNarration,
      r.debit || null,
      r.credit || null,
      r.balance,
      r.ledger,
      [r.balanceMismatch ? `Balance should be ${r.expectedBalance}` : "", r.isDuplicate ? "Possible duplicate" : ""].filter(Boolean).join("; "),
      r.rawNarration,
    ]),
  });

  const columns: DataTableColumn<CleanedBankRow>[] = [
    { key: "date", label: "Date", sortValue: (r) => r.date, render: (r) => <span className="whitespace-nowrap">{formatDmy(r.date) || r.date}</span> },
    { key: "mode", label: "Mode", sortValue: (r) => r.mode, render: (r) => <span className="rounded-full bg-[#e7eeff] px-2 py-0.5 text-xs font-semibold text-brand">{r.mode}</span> },
    { key: "party", label: "Paid To / From", render: (r) => <span>{r.counterparty || r.reference || "—"}</span> },
    { key: "narr", label: "Narration", render: (r) => (
      <span title={r.rawNarration} className="line-clamp-2 max-w-[280px] text-xs">
        {r.isDuplicate ? <strong className="text-[#92400e]">Possible duplicate: </strong> : null}
        {r.cleanNarration}
      </span>
    ) },
    { key: "dr", label: "Debit", align: "right", sortValue: (r) => r.debit, render: (r) => (r.debit > 0 ? formatINR(r.debit) : "—") },
    { key: "cr", label: "Credit", align: "right", sortValue: (r) => r.credit, render: (r) => (r.credit > 0 ? formatINR(r.credit) : "—") },
    {
      key: "bal",
      label: "Balance",
      align: "right",
      render: (r) => (
        <span className={r.balanceMismatch ? "font-semibold text-[#b91c1c]" : ""}>
          {r.balance !== null ? formatINR(r.balance) : "—"}
          {r.balanceMismatch ? <span className="block text-xs">should be {formatINR(r.expectedBalance ?? 0)}</span> : null}
        </span>
      ),
    },
    {
      key: "ledger",
      label: "Ledger",
      sortValue: (r) => r.ledger,
      render: (r) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            r.ledger === "Uncategorised" ? "bg-[#fef3c7] text-[#92400e]" : "bg-[#e6f7ef] text-[#00703d]"
          }`}
        >
          {r.ledger}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <SavedInputsBar
        hasSaved={hasSaved}
        saveLabel="Remember my rules"
        onSave={() => {
          if (!writeLocalJson(RULES_STORAGE_KEY, rules)) return "Could not save in this browser";
          setHasSaved(true);
        }}
        onClear={() => {
          removeLocalKey(RULES_STORAGE_KEY);
          setHasSaved(false);
          setRules(DEFAULT_CATEGORY_RULES);
        }}
      />

      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <FileDropzone
          label="Upload Bank Statement (Excel or CSV, not PDF)"
          accept=".xlsx,.csv"
          onFiles={handleFile}
          selectedNames={fileName ? [`${fileName} (${rawRows.length} rows)`] : []}
        />

        {error ? (
          <p role="alert" className="mt-3 text-sm text-[#f83434]">
            {error}
          </p>
        ) : null}

        {headers.length > 0 ? (
          <div className="mt-6 flex flex-col gap-5 border-t border-[#eceef2] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-h4 text-ink">Check Columns</h2>
              <label className="flex items-center gap-2.5 text-sm font-medium text-ink-black">
                <input type="checkbox" checked={dayFirst} onChange={(e) => setDayFirst(e.target.checked)} />
                <span>Dates are day first (DD/MM/YYYY)</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["dateCol", "Date *", true],
                  ["narrationCol", "Narration *", true],
                  ["debitCol", "Debit / Withdrawal", false],
                  ["creditCol", "Credit / Deposit", false],
                  ["amountCol", "Amount (one column for both)", false],
                  ["drCrFlagCol", "Dr / Cr Column", false],
                  ["balanceCol", "Running Balance", false],
                  ["referenceCol", "Reference / Cheque No.", false],
                ] as const
              ).map(([key, label, req]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted">{label}</label>
                  <select
                    value={mapping[key] === null ? "" : String(mapping[key])}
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

            <details className="rounded-2xl bg-[#f8f9fc] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-ink-black">
                Ledger Rules ({rules.length}): choose the ledger by a word in the narration
              </summary>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  {rules.map((r, i) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={r.keyword}
                        onChange={(e) => setRules((prev) => prev.map((x, idx) => (idx === i ? { ...x, keyword: e.target.value } : x)))}
                        placeholder="Keyword"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-[#e6e6e6] bg-white px-2.5 text-xs"
                      />
                      <span className="text-xs text-muted">→</span>
                      <input
                        type="text"
                        value={r.ledger}
                        onChange={(e) => setRules((prev) => prev.map((x, idx) => (idx === i ? { ...x, ledger: e.target.value } : x)))}
                        placeholder="Ledger Name"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-[#e6e6e6] bg-white px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setRules((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Remove rule ${r.keyword}`}
                        className="grid size-9 place-items-center text-base text-[#f83434]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setRules((prev) => [...prev, { id: `r-${Date.now()}`, keyword: "", ledger: "" }])}
                    className="mt-1 self-start text-xs font-semibold text-brand underline"
                  >
                    + Add keyword rule
                  </button>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-muted">Advanced: text or patterns to remove from narrations (one per line)</label>
                  <textarea
                    rows={5}
                    value={noiseText}
                    onChange={(e) => setNoiseText(e.target.value)}
                    className="rounded-xl border border-[#e6e6e6] bg-white p-2.5 font-mono text-xs"
                  />
                </div>
              </div>
            </details>
          </div>
        ) : null}
      </div>

      {cleaned ? (
        <div className="flex flex-col gap-5 rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-canvas px-3.5 py-1.5 font-medium">Rows: {cleaned.rows.length}</span>
              <span className="rounded-full bg-[#fee2e2]/60 px-3.5 py-1.5 font-medium text-[#b91c1c]">
                Debit: {formatINR(cleaned.totalDebit)}
              </span>
              <span className="rounded-full bg-[#e6f7ef] px-3.5 py-1.5 font-medium text-[#00703d]">
                Credit: {formatINR(cleaned.totalCredit)}
              </span>
              {cleaned.balanceMismatchCount > 0 ? (
                <span className="rounded-full bg-[#fef3c7] px-3.5 py-1.5 font-semibold text-[#92400e]">
                  {cleaned.balanceMismatchCount} balance(s) do not add up
                </span>
              ) : null}
              {cleaned.duplicateCount > 0 ? (
                <span className="rounded-full bg-[#fef3c7] px-3.5 py-1.5 font-semibold text-[#92400e]">
                  {cleaned.duplicateCount} possible duplicate(s)
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <DownloadExcelButton
                fileName="cleaned-bank-statement.xlsx"
                disabled={!cleaned.rows.length}
                sheets={() => [{ name: "Cleaned Statement", ...exportRows(cleaned), moneyColumns: [5, 6, 7] }]}
              />
              <DownloadButton
                outline
                label="Download as CSV"
                disabled={!cleaned.rows.length}
                onDownload={() => {
                  const exp = exportRows(cleaned);
                  return downloadCsv(exp.headers, exp.rows, "cleaned-bank-statement.csv");
                }}
              />
            </div>
          </div>

          {cleaned.uncategorisedCount > 0 ? (
            <p className="text-sm text-muted">
              {cleaned.uncategorisedCount} row(s) have no ledger yet. Add a word from their narration under Ledger Rules above.
            </p>
          ) : null}

          <div className="flex flex-col gap-3 rounded-2xl bg-[#f8f9fc] p-4 sm:flex-row sm:items-end sm:justify-between">
            <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium text-ink-black">
              <span>Taking this to Tally? Write your bank ledger&apos;s name as it is in Tally</span>
              <input
                type="text"
                value={bankLedger}
                onChange={(e) => setBankLedger(e.target.value)}
                className="h-11 max-w-md rounded-xl border border-[#e6e6e6] bg-white px-3 text-sm font-normal outline-none focus:border-brand"
              />
              <span className="text-xs font-normal text-muted">Upload the downloaded file in our Excel to Tally tool. Rows with no ledger go to Suspense A/c.</span>
            </label>
            <DownloadButton
              outline
              label="Download for Tally"
              disabled={!cleaned.rows.length}
              onDownload={() => downloadXlsx([bankToTallySheet(cleaned.rows, bankLedger)], "bank-vouchers-for-tally.xlsx")}
            />
          </div>

          <DataTable
            emptyText="No transactions could be read. Check that Date, Narration and the amount columns above are right."
            rows={cleaned.rows} columns={columns} rowKey={(r) => String(r.rowNumber)} />
        </div>
      ) : null}
    </div>
  );
}
