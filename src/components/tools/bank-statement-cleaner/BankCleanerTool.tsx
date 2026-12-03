"use client";

import { useMemo, useState } from "react";
import { DownloadIcon } from "@/components/common/Icons";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import DataTable, { type DataTableColumn } from "@/components/tools/result/DataTable";
import SavedInputsBar from "@/components/tools/shell/SavedInputsBar";
import {
  cleanBankStatement,
  DEFAULT_CATEGORY_RULES,
  DEFAULT_NOISE_PATTERNS,
  detectBankColumns,
  detectBankHeaderRow,
  type BankColumnMapping,
  type CategoryRule,
  type CleanedBankRow,
} from "@/lib/tools/bank";
import type { CellScalar } from "@/lib/tools/excel";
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
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const sheets = await readRawSpreadsheetGrid(file);
      const first = sheets.find((s) => s.grid.length > 1) ?? sheets[0];
      if (!first || first.grid.length < 2) {
        setError("Could not find statement rows in the file.");
        return;
      }
      const hIdx = detectBankHeaderRow(first.grid);
      const hdrs = first.grid[hIdx].map((c, idx) => String(c ?? "").trim() || `Col ${idx + 1}`);
      setFileName(file.name);
      setHeaders(hdrs);
      setRawRows(first.grid.slice(hIdx + 1));
      setMapping(detectBankColumns(hdrs));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read bank statement.");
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
      "Counterparty",
      "Reference",
      "Clean Narration",
      "Debit",
      "Credit",
      "Balance",
      "Ledger",
      "Flags",
    ],
    rows: res.rows.map((r) => [
      r.date,
      r.mode,
      r.counterparty,
      r.reference,
      r.cleanNarration,
      r.debit,
      r.credit,
      r.balance ?? "",
      r.ledger,
      [r.balanceMismatch ? "BALANCE_MISMATCH" : "", r.isDuplicate ? "DUPLICATE" : ""].filter(Boolean).join("; "),
    ]),
  });

  const columns: DataTableColumn<CleanedBankRow>[] = [
    { key: "date", label: "Date", sortValue: (r) => r.date, render: (r) => <span className="whitespace-nowrap">{r.date}</span> },
    { key: "mode", label: "Mode", sortValue: (r) => r.mode, render: (r) => <span className="rounded-full bg-[#e7eeff] px-2 py-0.5 text-xs font-semibold text-brand">{r.mode}</span> },
    { key: "party", label: "Counterparty / Ref", render: (r) => <span>{r.counterparty || r.reference || "—"}</span> },
    { key: "narr", label: "Clean Narration", render: (r) => <span className="line-clamp-2 max-w-[280px] text-xs">{r.cleanNarration}</span> },
    { key: "dr", label: "Debit", align: "right", sortValue: (r) => r.debit, render: (r) => (r.debit > 0 ? formatINR(r.debit) : "—") },
    { key: "cr", label: "Credit", align: "right", sortValue: (r) => r.credit, render: (r) => (r.credit > 0 ? formatINR(r.credit) : "—") },
    {
      key: "bal",
      label: "Balance",
      align: "right",
      render: (r) => (
        <span className={r.balanceMismatch ? "font-semibold text-[#b91c1c]" : ""}>
          {r.balance !== null ? formatINR(r.balance) : "—"}
          {r.balanceMismatch ? " ⚠" : ""}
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
            r.ledger === "Uncategorised" ? "bg-[#fef3c7] text-[#92400e]" : "bg-[#e6f7ef] text-[#00864a]"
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
        saveLabel="Save category rules locally"
        onSave={() => {
          if (writeLocalJson(RULES_STORAGE_KEY, rules)) setHasSaved(true);
        }}
        onClear={() => {
          removeLocalKey(RULES_STORAGE_KEY);
          setHasSaved(false);
        }}
      />

      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <FileDropzone
          label="Upload Bank Statement (.xlsx or .csv — v1 does not support PDF)"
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
              <h2 className="text-h4 text-ink">Column Mapping & Date Format</h2>
              <label className="flex items-center gap-2 text-xs font-medium text-ink-black">
                <input type="checkbox" checked={dayFirst} onChange={(e) => setDayFirst(e.target.checked)} className="size-4 accent-brand" />
                <span>Indian Date Format (DD/MM/YYYY)</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["dateCol", "Date *", true],
                  ["narrationCol", "Narration *", true],
                  ["debitCol", "Debit / Withdrawal", false],
                  ["creditCol", "Credit / Deposit", false],
                  ["amountCol", "Single Signed Amount", false],
                  ["drCrFlagCol", "Dr/Cr Indicator Col", false],
                  ["balanceCol", "Running Balance", false],
                  ["referenceCol", "Ref / Cheque Col", false],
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
                Category Rules ({rules.length}) & Noise Regexes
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
                        className="h-9 flex-1 rounded-lg border border-[#e6e6e6] bg-white px-2.5 text-xs"
                      />
                      <span className="text-xs text-muted">→</span>
                      <input
                        type="text"
                        value={r.ledger}
                        onChange={(e) => setRules((prev) => prev.map((x, idx) => (idx === i ? { ...x, ledger: e.target.value } : x)))}
                        placeholder="Ledger Name"
                        className="h-9 flex-1 rounded-lg border border-[#e6e6e6] bg-white px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setRules((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-xs text-[#f83434]"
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
                  <label className="text-xs font-medium text-muted">Noise Regexes to Strip (one per line)</label>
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
              <span className="rounded-full bg-[#e6f7ef] px-3.5 py-1.5 font-medium text-[#00864a]">
                Credit: {formatINR(cleaned.totalCredit)}
              </span>
              {cleaned.balanceMismatchCount > 0 ? (
                <span className="rounded-full bg-[#fef3c7] px-3.5 py-1.5 font-semibold text-[#92400e]">
                  {cleaned.balanceMismatchCount} balance mismatch(es)
                </span>
              ) : null}
              {cleaned.duplicateCount > 0 ? (
                <span className="rounded-full bg-[#fef3c7] px-3.5 py-1.5 font-semibold text-[#92400e]">
                  {cleaned.duplicateCount} possible duplicate(s)
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const exp = exportRows(cleaned);
                  void downloadCsv(exp.headers, exp.rows, "cleaned-bank-statement.csv");
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#e6e6e6] px-4 text-xs font-semibold hover:border-brand"
              >
                <DownloadIcon />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const exp = exportRows(cleaned);
                  void downloadXlsx([{ name: "Cleaned Statement", headers: exp.headers, rows: exp.rows }], "cleaned-bank-statement.xlsx");
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-brand px-5 text-xs font-semibold text-white"
              >
                <DownloadIcon />
                <span>Export Excel (.xlsx)</span>
              </button>
            </div>
          </div>

          <DataTable rows={cleaned.rows} columns={columns} rowKey={(r) => String(r.rowNumber)} />
        </div>
      ) : null}
    </div>
  );
}
