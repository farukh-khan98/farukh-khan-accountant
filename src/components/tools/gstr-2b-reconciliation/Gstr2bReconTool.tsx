"use client";

import { useEffect, useRef, useState } from "react";
import { DownloadIcon, SearchIcon } from "@/components/common/Icons";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import NumberField from "@/components/tools/fields/NumberField";
import DataTable, { type DataTableColumn } from "@/components/tools/result/DataTable";
import SavedInputsBar from "@/components/tools/shell/SavedInputsBar";
import type { CellScalar } from "@/lib/tools/excel";
import { formatINR } from "@/lib/tools/money";
import {
  detectReconColumns,
  detectReconHeaderRow,
  parseGstr2bJson,
} from "@/lib/tools/recon/normalise";
import { createReconWorker } from "@/lib/tools/recon/createWorker";
import type {
  ReconColumnMapping,
  ReconInvoiceRow,
  ReconMatchedPair,
  ReconResult,
} from "@/lib/tools/recon/types";
import type { ReconWorkerRequest, ReconWorkerResponse } from "@/lib/tools/recon/worker";
import { downloadXlsx, readRawSpreadsheetGrid } from "@/lib/tools/spreadsheetIo";
import { hasLocalKey, readLocalJson, removeLocalKey, writeLocalJson } from "@/lib/tools/storage";

const MAPPING_STORAGE_KEY = "fk_recon_mapping_v1";

interface TableSource {
  fileName: string;
  headers: string[];
  rows: CellScalar[][];
  mapping: ReconColumnMapping;
}

type ResultTab = "matched" | "mismatched" | "onlyBooks" | "only2b";

function MappingRow({
  title,
  headers,
  mapping,
  onChange,
}: {
  title: string;
  headers: string[];
  mapping: ReconColumnMapping;
  onChange: (next: ReconColumnMapping) => void;
}) {
  const fields: Array<{ key: keyof ReconColumnMapping; label: string; required?: boolean }> = [
    { key: "gstinCol", label: "Supplier GSTIN", required: true },
    { key: "supplierCol", label: "Supplier Name" },
    { key: "invoiceNoCol", label: "Invoice Number", required: true },
    { key: "invoiceDateCol", label: "Invoice Date" },
    { key: "taxableCol", label: "Taxable Value", required: true },
    { key: "igstCol", label: "IGST" },
    { key: "cgstCol", label: "CGST" },
    { key: "sgstCol", label: "SGST / UTGST" },
    { key: "cessCol", label: "Cess" },
    { key: "totalCol", label: "Total Value" },
    { key: "docTypeCol", label: "Doc Type (INV/CN)" },
  ];

  return (
    <div className="rounded-2xl border border-[#eceef2] bg-[#f8f9fc] p-4">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {fields.map((f) => {
          const val = mapping[f.key];
          return (
            <div key={f.key} className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted">
                {f.label}
                {f.required ? " *" : ""}
              </label>
              <select
                value={val === null || val === undefined ? "" : String(val)}
                onChange={(e) => {
                  const nextVal = e.target.value === "" ? null : Number(e.target.value);
                  onChange({
                    ...mapping,
                    [f.key]: f.required ? (nextVal ?? 0) : nextVal,
                  });
                }}
                className="h-10 rounded-xl border border-[#e6e6e6] bg-white px-2.5 text-xs text-ink-black outline-none focus:border-brand"
              >
                {!f.required ? <option value="">(None)</option> : null}
                {headers.map((h, i) => (
                  <option key={`${h}-${i}`} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Gstr2bReconTool() {
  const workerRef = useRef<Worker | null>(null);

  const [portalTable, setPortalTable] = useState<TableSource | null>(null);
  const [portalJsonRows, setPortalJsonRows] = useState<{ fileName: string; rows: ReconInvoiceRow[] } | null>(null);
  const [booksTable, setBooksTable] = useState<TableSource | null>(null);

  const [amountTol, setAmountTol] = useState(1);
  const [pctTol, setPctTol] = useState(0);
  const [dateWindow, setDateWindow] = useState(3);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, stage: "" });
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReconResult | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("matched");
  const [search, setSearch] = useState("");
  const [hasSavedMapping, setHasSavedMapping] = useState(() => hasLocalKey(MAPPING_STORAGE_KEY));

  // Manual force-match selection
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedPortalId, setSelectedPortalId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handlePortalFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      if (file.name.toLowerCase().endsWith(".json")) {
        const text = await file.text();
        const parsed = parseGstr2bJson(text);
        setPortalJsonRows({ fileName: file.name, rows: parsed.invoices });
        setPortalTable(null);
        return;
      }
      const sheets = await readRawSpreadsheetGrid(file);
      // Prefer B2B sheet if present, else first non-empty sheet
      const target =
        sheets.find((s) => /b2b/i.test(s.sheetName) && s.grid.length > 1) ??
        sheets.find((s) => s.grid.length > 1) ??
        sheets[0];
      if (!target || target.grid.length < 2) {
        setError("Could not find tabular rows in the GSTR-2B file.");
        return;
      }
      const hRow = detectReconHeaderRow(target.grid);
      const headers = target.grid[hRow].map((c, idx) => String(c ?? "").trim() || `Col ${idx + 1}`);
      const rows = target.grid.slice(hRow + 1);
      setPortalTable({ fileName: file.name, headers, rows, mapping: detectReconColumns(headers) });
      setPortalJsonRows(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse GSTR-2B file.");
    }
  };

  const handleBooksFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      const sheets = await readRawSpreadsheetGrid(file);
      const target = sheets.find((s) => s.grid.length > 1) ?? sheets[0];
      if (!target || target.grid.length < 2) {
        setError("Could not find tabular rows in your purchase register.");
        return;
      }
      const hRow = detectReconHeaderRow(target.grid);
      const headers = target.grid[hRow].map((c, idx) => String(c ?? "").trim() || `Col ${idx + 1}`);
      const rows = target.grid.slice(hRow + 1);
      let mapping = detectReconColumns(headers);
      const saved = readLocalJson<{ books?: ReconColumnMapping }>(MAPPING_STORAGE_KEY, {});
      if (saved.books && saved.books.gstinCol < headers.length) mapping = saved.books;
      setBooksTable({ fileName: file.name, headers, rows, mapping });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse purchase register.");
    }
  };

  const runReconciliation = () => {
    if (!booksTable || (!portalTable && !portalJsonRows)) return;
    setError(null);
    setRunning(true);
    setProgress({ percent: 2, stage: "Starting Web Worker..." });

    workerRef.current?.terminate();
    const worker = createReconWorker();
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<ReconWorkerResponse>) => {
      const msg = e.data;
      if (msg.type === "progress") {
        setProgress({ percent: msg.percent, stage: msg.stage });
      } else if (msg.type === "result") {
        setResult(msg.result);
        setRunning(false);
        setSelectedBookId(null);
        setSelectedPortalId(null);
        worker.terminate();
      } else if (msg.type === "error") {
        setError(msg.message);
        setRunning(false);
        worker.terminate();
      }
    };

    worker.onerror = (ev) => {
      setError(ev.message || "Worker execution error.");
      setRunning(false);
      worker.terminate();
    };

    const req: ReconWorkerRequest = {
      type: "reconcile",
      booksRows: booksTable.rows,
      booksMapping: booksTable.mapping,
      portalMode: portalJsonRows ? "json" : "table",
      portalRows: portalTable?.rows,
      portalMapping: portalTable?.mapping,
      portalPreParsed: portalJsonRows?.rows,
      options: {
        amountTolerance: Math.max(0, amountTol),
        percentTolerance: pctTol > 0 ? pctTol : undefined,
        dateWindowDays: Math.max(0, dateWindow),
        fuzzyThreshold: 0.85,
      },
    };
    worker.postMessage(req);
  };

  const forceMatchSelected = () => {
    if (!result || !selectedBookId || !selectedPortalId) return;
    const book = result.onlyInBooks.find((b) => b.rowId === selectedBookId);
    const portal = result.onlyIn2b.find((p) => p.rowId === selectedPortalId);
    if (!book || !portal) return;

    const newPair: ReconMatchedPair = {
      id: `manual-${Date.now()}`,
      matchKind: "exact",
      similarity: 1,
      book,
      portal,
      taxableDiff: Number((book.taxable - portal.taxable).toFixed(2)),
      igstDiff: Number((book.igst - portal.igst).toFixed(2)),
      cgstDiff: Number((book.cgst - portal.cgst).toFixed(2)),
      sgstDiff: Number((book.sgst - portal.sgst).toFixed(2)),
      cessDiff: Number((book.cess - portal.cess).toFixed(2)),
      totalDiff: Number((book.total - portal.total).toFixed(2)),
    };

    const nextBooks = result.onlyInBooks.filter((b) => b.rowId !== selectedBookId);
    const nextPortal = result.onlyIn2b.filter((p) => p.rowId !== selectedPortalId);
    const nextMatched = [newPair, ...result.matched];

    setResult({
      ...result,
      matched: nextMatched,
      onlyInBooks: nextBooks,
      onlyIn2b: nextPortal,
      summary: {
        ...result.summary,
        matchedCount: nextMatched.length,
        onlyInBooksCount: nextBooks.length,
        onlyIn2bCount: nextPortal.length,
      },
    });
    setSelectedBookId(null);
    setSelectedPortalId(null);
  };

  const clearAll = () => {
    workerRef.current?.terminate();
    setPortalTable(null);
    setPortalJsonRows(null);
    setBooksTable(null);
    setResult(null);
    setError(null);
  };

  const exportReport = async () => {
    if (!result) return;
    const s = result.summary;
    const pairHeaders = [
      "Status",
      "GSTIN",
      "Supplier",
      "Books Inv No",
      "2B Inv No",
      "Books Taxable",
      "2B Taxable",
      "Taxable Diff",
      "IGST Diff",
      "CGST Diff",
      "SGST Diff",
      "2B ITC Flag",
    ];
    const mapPair = (p: ReconMatchedPair): CellScalar[] => [
      p.matchKind.toUpperCase(),
      p.book.gstin,
      p.portal.supplierName || p.book.supplierName,
      p.book.invoiceNo,
      p.portal.invoiceNo,
      p.book.taxable,
      p.portal.taxable,
      p.taxableDiff,
      p.igstDiff,
      p.cgstDiff,
      p.sgstDiff,
      p.portal.itcAvailableFlag ?? "",
    ];
    const singleHeaders = ["GSTIN", "Supplier", "Invoice No", "Date", "Taxable", "IGST", "CGST", "SGST", "Total", "ITC Flag"];
    const mapSingle = (r: ReconInvoiceRow): CellScalar[] => [
      r.gstin,
      r.supplierName,
      r.invoiceNo,
      r.invoiceDate,
      r.taxable,
      r.igst,
      r.cgst,
      r.sgst,
      r.total,
      r.itcAvailableFlag ?? "",
    ];

    await downloadXlsx(
      [
        {
          name: "Summary",
          headers: ["Metric", "Count", "Tax Amount"],
          rows: [
            ["Books Invoices (B2B)", s.booksCount, ""],
            ["GSTR-2B Invoices", s.portalCount, ""],
            ["B2C / Blank GSTIN Ignored (Books)", s.b2cIgnoredBooks, ""],
            ["Matched", s.matchedCount, s.matchedTaxTotal],
            ["Mismatched", s.mismatchCount, s.mismatchDiffTotal],
            ["Only in Books", s.onlyInBooksCount, s.onlyInBooksTaxTotal],
            ["Only in GSTR-2B", s.onlyIn2bCount, s.onlyIn2bTaxTotal],
          ],
        },
        { name: "Matched", headers: pairHeaders, rows: result.matched.map(mapPair) },
        { name: "Mismatched", headers: pairHeaders, rows: result.mismatched.map(mapPair) },
        { name: "Only in Books", headers: singleHeaders, rows: result.onlyInBooks.map(mapSingle) },
        { name: "Only in GSTR-2B", headers: singleHeaders, rows: result.onlyIn2b.map(mapSingle) },
      ],
      "gstr2b-reconciliation-report.xlsx",
    );
  };

  const q = search.trim().toLowerCase();
  const filterPair = (p: ReconMatchedPair) =>
    !q || `${p.book.gstin} ${p.book.invoiceNo} ${p.portal.invoiceNo} ${p.portal.supplierName}`.toLowerCase().includes(q);
  const filterSingle = (r: ReconInvoiceRow) =>
    !q || `${r.gstin} ${r.invoiceNo} ${r.supplierName}`.toLowerCase().includes(q);

  const pairColumns: DataTableColumn<ReconMatchedPair>[] = [
    {
      key: "kind",
      label: "Match",
      sortValue: (p) => p.matchKind,
      render: (p) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
            p.matchKind === "mismatch"
              ? "bg-[#fee2e2] text-[#b91c1c]"
              : p.matchKind === "fuzzy"
                ? "bg-[#fef3c7] text-[#92400e]"
                : "bg-[#e6f7ef] text-[#00703d]"
          }`}
        >
          {p.matchKind === "fuzzy" ? "Probable" : p.matchKind}
        </span>
      ),
    },
    { key: "gstin", label: "GSTIN", sortValue: (p) => p.book.gstin, render: (p) => <span className="font-mono text-xs">{p.book.gstin}</span> },
    { key: "inv", label: "Books / 2B Inv", sortValue: (p) => p.book.invoiceNo, render: (p) => `${p.book.invoiceNo} / ${p.portal.invoiceNo}` },
    { key: "taxable", label: "Books Taxable", align: "right", sortValue: (p) => p.book.taxable, render: (p) => formatINR(p.book.taxable) },
    { key: "pTaxable", label: "2B Taxable", align: "right", sortValue: (p) => p.portal.taxable, render: (p) => formatINR(p.portal.taxable) },
    {
      key: "diff",
      label: "Total Diff",
      align: "right",
      sortValue: (p) => p.totalDiff,
      render: (p) => <span className={Math.abs(p.totalDiff) > 0 ? "font-semibold text-[#b91c1c]" : ""}>{formatINR(p.totalDiff)}</span>,
    },
  ];

  const singleColumns = (kind: "books" | "2b"): DataTableColumn<ReconInvoiceRow>[] => [
    {
      key: "pick",
      label: "Force",
      render: (r) => {
        const picked = kind === "books" ? selectedBookId === r.rowId : selectedPortalId === r.rowId;
        return (
          <input
            type="radio"
            name={`pick-${kind}`}
            checked={picked}
            onChange={() => (kind === "books" ? setSelectedBookId(r.rowId) : setSelectedPortalId(r.rowId))}
            aria-label={`Select ${r.invoiceNo} for manual force match`}
          />
        );
      },
    },
    { key: "gstin", label: "GSTIN", sortValue: (r) => r.gstin, render: (r) => <span className="font-mono text-xs">{r.gstin}</span> },
    { key: "sup", label: "Supplier", sortValue: (r) => r.supplierName, render: (r) => r.supplierName || "—" },
    { key: "inv", label: "Invoice No", sortValue: (r) => r.invoiceNo, render: (r) => r.invoiceNo },
    { key: "date", label: "Date", sortValue: (r) => r.invoiceDate, render: (r) => r.invoiceDate || "—" },
    { key: "taxable", label: "Taxable", align: "right", sortValue: (r) => r.taxable, render: (r) => formatINR(r.taxable) },
    { key: "total", label: "Total", align: "right", sortValue: (r) => r.total, render: (r) => formatINR(r.total) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <SavedInputsBar
        hasSaved={hasSavedMapping}
        saveLabel="Save column mappings"
        onSave={() => {
          if (!booksTable) return;
          if (writeLocalJson(MAPPING_STORAGE_KEY, { books: booksTable.mapping })) setHasSavedMapping(true);
        }}
        onClear={() => {
          removeLocalKey(MAPPING_STORAGE_KEY);
          setHasSavedMapping(false);
        }}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-6">
          <FileDropzone
            label="1. Upload GSTR-2B (.xlsx or portal .json)"
            accept=".xlsx,.json"
            onFiles={handlePortalFile}
            selectedNames={
              portalTable ? [portalTable.fileName] : portalJsonRows ? [`${portalJsonRows.fileName} (${portalJsonRows.rows.length} invoices)`] : []
            }
          />
        </div>
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-6">
          <FileDropzone
            label="2. Upload Purchase Register (.xlsx or .csv)"
            accept=".xlsx,.csv"
            onFiles={handleBooksFile}
            selectedNames={booksTable ? [`${booksTable.fileName} (${booksTable.rows.length} rows)`] : []}
          />
        </div>
      </div>

      {portalTable || booksTable ? (
        <div className="flex flex-col gap-4 rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-6">
          <h2 className="text-h4 text-ink">Column Mapping & Tolerances</h2>
          {portalTable ? (
            <MappingRow
              title={`GSTR-2B Columns (${portalTable.fileName})`}
              headers={portalTable.headers}
              mapping={portalTable.mapping}
              onChange={(mapping) => setPortalTable({ ...portalTable, mapping })}
            />
          ) : null}
          {booksTable ? (
            <MappingRow
              title={`Purchase Register Columns (${booksTable.fileName})`}
              headers={booksTable.headers}
              mapping={booksTable.mapping}
              onChange={(mapping) => setBooksTable({ ...booksTable, mapping })}
            />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField label="Amount Tolerance (₹)" value={amountTol} onChange={setAmountTol} min={0} step={0.5} />
            <NumberField label="Optional % Tolerance" value={pctTol} onChange={setPctTol} min={0} max={10} step={0.1} suffix="%" />
            <NumberField label="Fuzzy Date Window (Days)" value={dateWindow} onChange={setDateWindow} min={0} max={30} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={clearAll}
              className="min-h-[44px] rounded-full border border-[#e6e6e6] px-5 text-sm font-medium text-[#f83434] hover:border-[#f83434]"
            >
              Clear Data
            </button>
            <button
              type="button"
              disabled={running || !booksTable || (!portalTable && !portalJsonRows)}
              onClick={runReconciliation}
              className="min-h-[48px] rounded-full bg-brand px-7 text-sm font-semibold text-white shadow-[0_10px_25px_rgb(18_86_255/0.3)] disabled:opacity-40"
            >
              {running ? `Matching (${progress.percent}%)…` : "Run Reconciliation"}
            </button>
          </div>
          {running ? (
            <div className="text-xs font-medium text-brand">{progress.stage}</div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="rounded-2xl border border-[#f83434]/40 bg-[#fee2e2]/60 px-5 py-3 text-sm text-[#b91c1c]">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="flex flex-col gap-5 rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-h4 text-ink">Reconciliation Results</h2>
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-5 text-sm font-medium text-white"
            >
              <DownloadIcon />
              <span>Download Excel Report (.xlsx)</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-[#e6f7ef]/80 p-4">
              <div className="text-xs font-medium text-[#00703d]">Matched</div>
              <div className="mt-1 font-heading text-2xl font-semibold text-ink">{result.summary.matchedCount}</div>
              <div className="text-xs text-muted">Tax: {formatINR(result.summary.matchedTaxTotal)}</div>
            </div>
            <div className="rounded-2xl bg-[#fef3c7]/80 p-4">
              <div className="text-xs font-medium text-[#92400e]">Mismatched</div>
              <div className="mt-1 font-heading text-2xl font-semibold text-ink">{result.summary.mismatchCount}</div>
              <div className="text-xs text-muted">Diff: {formatINR(result.summary.mismatchDiffTotal)}</div>
            </div>
            <div className="rounded-2xl bg-[#fee2e2]/60 p-4">
              <div className="text-xs font-medium text-[#b91c1c]">Only in Books</div>
              <div className="mt-1 font-heading text-2xl font-semibold text-ink">{result.summary.onlyInBooksCount}</div>
              <div className="text-xs text-muted">Tax: {formatINR(result.summary.onlyInBooksTaxTotal)}</div>
            </div>
            <div className="rounded-2xl bg-[#e7eeff]/80 p-4">
              <div className="text-xs font-medium text-brand">Only in GSTR-2B</div>
              <div className="mt-1 font-heading text-2xl font-semibold text-ink">{result.summary.onlyIn2bCount}</div>
              <div className="text-xs text-muted">Tax: {formatINR(result.summary.onlyIn2bTaxTotal)}</div>
            </div>
          </div>

          {selectedBookId && selectedPortalId ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-[#e7eeff]/70 px-4 py-3 text-sm">
              <span>Ready to force-match 1 Books invoice with 1 GSTR-2B invoice.</span>
              <button type="button" onClick={forceMatchSelected} className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white">
                Confirm Force Match
              </button>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["matched", `Matched (${result.matched.length})`],
                  ["mismatched", `Mismatched (${result.mismatched.length})`],
                  ["onlyBooks", `Only in Books (${result.onlyInBooks.length})`],
                  ["only2b", `Only in 2B (${result.onlyIn2b.length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${
                    activeTab === id ? "bg-brand text-white" : "bg-canvas text-ink-black hover:bg-[#e7eeff]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by GSTIN, invoice, supplier..."
                className="h-10 rounded-xl border border-[#e6e6e6] pr-3 pl-9 text-xs outline-none focus:border-brand"
              />
            </div>
          </div>

          {activeTab === "matched" ? (
            <DataTable rows={result.matched.filter(filterPair)} columns={pairColumns} rowKey={(p) => p.id} />
          ) : null}
          {activeTab === "mismatched" ? (
            <DataTable rows={result.mismatched.filter(filterPair)} columns={pairColumns} rowKey={(p) => p.id} />
          ) : null}
          {activeTab === "onlyBooks" ? (
            <DataTable rows={result.onlyInBooks.filter(filterSingle)} columns={singleColumns("books")} rowKey={(r) => r.rowId} />
          ) : null}
          {activeTab === "only2b" ? (
            <DataTable rows={result.onlyIn2b.filter(filterSingle)} columns={singleColumns("2b")} rowKey={(r) => r.rowId} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
