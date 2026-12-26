"use client";

import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/common/Icons";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import NumberField from "@/components/tools/fields/NumberField";
import DataTable, { type DataTableColumn } from "@/components/tools/result/DataTable";
import DownloadExcelButton from "@/components/tools/result/DownloadExcelButton";
import SavedInputsBar from "@/components/tools/shell/SavedInputsBar";
import { formatDmy } from "@/lib/tools/dateInput";
import { type CellScalar, parseFlexibleDate } from "@/lib/tools/excel";
import { formatINR } from "@/lib/tools/money";
import {
  detectReconColumns,
  parseGstr2bJson,
  readPortalSheets,
  readReconTable,
} from "@/lib/tools/recon/normalise";
import { buildPair, summarise } from "@/lib/tools/recon/match";
import { createReconWorker } from "@/lib/tools/recon/createWorker";
import type {
  MatchKind,
  ReconColumnMapping,
  ReconInvoiceRow,
  ReconMatchedPair,
  ReconResult,
} from "@/lib/tools/recon/types";
import type { ReconWorkerRequest, ReconWorkerResponse } from "@/lib/tools/recon/worker";
import { readRawSpreadsheetGrid, type SheetExport } from "@/lib/tools/spreadsheetIo";
import { hasLocalKey, readLocalJson, removeLocalKey, writeLocalJson } from "@/lib/tools/storage";

const MAPPING_STORAGE_KEY = "fk_recon_mapping_v1";

interface TableSource {
  fileName: string;
  headers: string[];
  rows: CellScalar[][];
  mapping: ReconColumnMapping;
  /** GSTR-2B only: credit and debit notes from their own sheet, and amended sheets that are not used */
  notes?: ReconInvoiceRow[];
  amended?: string[];
}

const MATCH_LABELS: Record<MatchKind, string> = {
  exact: "Exact",
  loose: "Same number, other style",
  fuzzy: "Probable",
  manual: "Linked by you",
  mismatch: "Amount differs",
};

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
    { key: "docTypeCol", label: "Invoice / Credit Note Type" },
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
      const portal = readPortalSheets(sheets);
      if (!portal) {
        setError("This GSTR-2B file has no rows. Download it again from the GST portal.");
        return;
      }
      setPortalTable({ fileName: file.name, ...portal, mapping: detectReconColumns(portal.headers) });
      setPortalJsonRows(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "This GSTR-2B file could not be read.");
    }
  };

  const handleBooksFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      const sheets = await readRawSpreadsheetGrid(file);
      const target = sheets.find((s) => s.grid.length > 1);
      if (!target) {
        setError("Your purchase register has no rows.");
        return;
      }
      const { headers, rows } = readReconTable(target.grid);
      const saved = readLocalJson<{ headers?: string[]; books?: ReconColumnMapping }>(MAPPING_STORAGE_KEY, {});
      // Saved columns only fit a file with the same headings
      const sameFile = saved.books && saved.headers?.join("|") === headers.join("|");
      setBooksTable({ fileName: file.name, headers, rows, mapping: sameFile && saved.books ? saved.books : detectReconColumns(headers) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "This purchase register could not be read.");
    }
  };

  // Results shown for the old limits would be wrong
  const changeLimit = (set: (n: number) => void) => (n: number) => {
    set(n);
    setResult(null);
  };

  const runReconciliation = () => {
    if (!booksTable || (!portalTable && !portalJsonRows)) return;
    setError(null);
    setResult(null);
    setRunning(true);
    setProgress({ percent: 2, stage: "Starting..." });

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
      setError(ev.message || "The files could not be matched. Please try again.");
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
      portalPreParsed: portalJsonRows?.rows ?? portalTable?.notes,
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
    const book = pickedBook;
    const portal = pickedPortal;
    if (!result || !book || !portal) return;

    const lists = {
      matched: [buildPair(book, portal, "manual", 1, `manual-${book.rowId}`), ...result.matched],
      mismatched: result.mismatched,
      onlyInBooks: result.onlyInBooks.filter((b) => b !== book),
      onlyIn2b: result.onlyIn2b.filter((p) => p !== portal),
    };
    setResult({ ...lists, summary: summarise(lists, result.summary) });
    setActiveTab("matched");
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
    setRunning(false);
    setSelectedBookId(null);
    setSelectedPortalId(null);
  };

  const reportSheets = (): SheetExport[] => {
    if (!result) return [];
    const day = (iso: string) => parseFlexibleDate(iso);
    const s = result.summary;
    const pairHeaders = [
      "Status",
      "GSTIN",
      "Supplier",
      "Books Invoice No",
      "2B Invoice No",
      "Books Date",
      "2B Date",
      "Books Taxable",
      "2B Taxable",
      "Taxable Diff",
      "IGST Diff",
      "CGST Diff",
      "SGST Diff",
      "Cess Diff",
      "Total Diff",
      "ITC Available (2B)",
    ];
    const mapPair = (p: ReconMatchedPair): CellScalar[] => [
      MATCH_LABELS[p.matchKind],
      p.book.gstin,
      p.portal.supplierName || p.book.supplierName,
      p.book.invoiceNo,
      p.portal.invoiceNo,
      day(p.book.invoiceDate),
      day(p.portal.invoiceDate),
      p.book.taxable,
      p.portal.taxable,
      p.taxableDiff,
      p.igstDiff,
      p.cgstDiff,
      p.sgstDiff,
      p.cessDiff,
      p.totalDiff,
      p.portal.itcAvailableFlag ?? "",
    ];
    const singleHeaders = ["GSTIN", "Supplier", "Invoice No", "Date", "Taxable", "IGST", "CGST", "SGST", "Cess", "Total", "ITC Available (2B)"];
    const mapSingle = (r: ReconInvoiceRow): CellScalar[] => [
      r.gstin,
      r.supplierName,
      r.invoiceNo,
      day(r.invoiceDate),
      r.taxable,
      r.igst,
      r.cgst,
      r.sgst,
      r.cess,
      r.total,
      r.itcAvailableFlag ?? "",
    ];

    const pairMoney = [7, 8, 9, 10, 11, 12, 13, 14];
    const singleMoney = [4, 5, 6, 7, 8, 9];
    return [
      {
        name: "Summary",
        headers: ["Result", "Invoices", "Tax Amount"],
        rows: [
          ["Invoices in your purchase register", s.booksCount, null],
          ["Invoices in GSTR-2B", s.portalCount, null],
          ["Purchases without a supplier GSTIN (not matched)", s.b2cIgnoredBooks, null],
          ["Matched", s.matchedCount, s.matchedTaxTotal],
          ["Amount differs (tax in books less tax in 2B)", s.mismatchCount, s.mismatchDiffTotal],
          ["Only in your books", s.onlyInBooksCount, s.onlyInBooksTaxTotal],
          ["Only in GSTR-2B", s.onlyIn2bCount, s.onlyIn2bTaxTotal],
        ],
        moneyColumns: [2],
      },
      { name: "Matched", headers: pairHeaders, rows: result.matched.map(mapPair), moneyColumns: pairMoney },
      { name: "Amount Differs", headers: pairHeaders, rows: result.mismatched.map(mapPair), moneyColumns: pairMoney },
      { name: "Only in Books", headers: singleHeaders, rows: result.onlyInBooks.map(mapSingle), moneyColumns: singleMoney },
      { name: "Only in GSTR-2B", headers: singleHeaders, rows: result.onlyIn2b.map(mapSingle), moneyColumns: singleMoney },
    ];
  };

  const pickedBook = result?.onlyInBooks.find((b) => b.rowId === selectedBookId);
  const pickedPortal = result?.onlyIn2b.find((p) => p.rowId === selectedPortalId);

  const q = search.trim().toLowerCase();
  const filterPair = (p: ReconMatchedPair) =>
    !q || `${p.book.gstin} ${p.book.invoiceNo} ${p.portal.invoiceNo} ${p.portal.supplierName} ${p.book.supplierName}`.toLowerCase().includes(q);
  const filterSingle = (r: ReconInvoiceRow) =>
    !q || `${r.gstin} ${r.invoiceNo} ${r.supplierName}`.toLowerCase().includes(q);

  const pairColumns: DataTableColumn<ReconMatchedPair>[] = [
    {
      key: "kind",
      label: "Match",
      sortValue: (p) => p.matchKind,
      render: (p) => (
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
            p.matchKind === "mismatch"
              ? "bg-[#fee2e2] text-[#b91c1c]"
              : p.matchKind === "fuzzy"
                ? "bg-[#fef3c7] text-[#92400e]"
                : "bg-[#e6f7ef] text-[#00703d]"
          }`}
        >
          {MATCH_LABELS[p.matchKind]}
        </span>
      ),
    },
    { key: "gstin", label: "GSTIN", sortValue: (p) => p.book.gstin, render: (p) => <span className="font-mono text-xs">{p.book.gstin}</span> },
    { key: "sup", label: "Supplier", sortValue: (p) => p.portal.supplierName || p.book.supplierName, render: (p) => p.portal.supplierName || p.book.supplierName || "—" },
    { key: "inv", label: "Invoice (Books / 2B)", sortValue: (p) => p.book.invoiceNo, render: (p) => `${p.book.invoiceNo} / ${p.portal.invoiceNo}` },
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
      label: "Link",
      render: (r) => {
        const picked = kind === "books" ? selectedBookId === r.rowId : selectedPortalId === r.rowId;
        return (
          <input
            type="radio"
            name={`pick-${kind}`}
            checked={picked}
            onChange={() => (kind === "books" ? setSelectedBookId(r.rowId) : setSelectedPortalId(r.rowId))}
            aria-label={`Select ${r.invoiceNo} to link by hand`}
          />
        );
      },
    },
    { key: "gstin", label: "GSTIN", sortValue: (r) => r.gstin, render: (r) => <span className="font-mono text-xs">{r.gstin}</span> },
    { key: "sup", label: "Supplier", sortValue: (r) => r.supplierName, render: (r) => r.supplierName || "—" },
    { key: "inv", label: "Invoice No", sortValue: (r) => r.invoiceNo, render: (r) => r.invoiceNo },
    { key: "date", label: "Date", sortValue: (r) => r.invoiceDate, render: (r) => formatDmy(r.invoiceDate) || "—" },
    { key: "taxable", label: "Taxable", align: "right", sortValue: (r) => r.taxable, render: (r) => formatINR(r.taxable) },
    { key: "total", label: "Total", align: "right", sortValue: (r) => r.total, render: (r) => formatINR(r.total) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <SavedInputsBar
        hasSaved={hasSavedMapping}
        saveLabel="Remember my columns"
        onSave={() => {
          if (!booksTable) return "Upload your purchase register first";
          if (!writeLocalJson(MAPPING_STORAGE_KEY, { headers: booksTable.headers, books: booksTable.mapping })) return "Could not save in this browser";
          setHasSavedMapping(true);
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
          <h2 className="text-h4 text-ink">Check Columns & Limits</h2>
          {portalTable ? (
            <MappingRow
              title={`GSTR-2B Columns (${portalTable.fileName})`}
              headers={portalTable.headers}
              mapping={portalTable.mapping}
              onChange={(mapping) => {
                setPortalTable({ ...portalTable, mapping });
                setResult(null);
              }}
            />
          ) : null}
          {booksTable ? (
            <MappingRow
              title={`Purchase Register Columns (${booksTable.fileName})`}
              headers={booksTable.headers}
              mapping={booksTable.mapping}
              onChange={(mapping) => {
                setBooksTable({ ...booksTable, mapping });
                setResult(null);
              }}
            />
          ) : null}

          {portalTable?.notes?.length ? (
            <p className="text-sm text-muted">{portalTable.notes.length} credit / debit note(s) from the B2B-CDNR sheet are also included.</p>
          ) : null}
          {portalTable?.amended?.length ? (
            <p className="rounded-xl bg-[#fef3c7]/70 px-4 py-2.5 text-sm text-[#92400e]">
              This file also has amended invoices ({portalTable.amended.join(", ")}). They are not matched here, so check them yourself.
            </p>
          ) : null}
          {[portalTable, booksTable].map((t) =>
            t && t.mapping.igstCol === null && t.mapping.cgstCol === null && t.mapping.sgstCol === null ? (
              <p key={t.fileName} className="rounded-xl bg-[#fef3c7]/70 px-4 py-2.5 text-sm text-[#92400e]">
                No tax column was found in {t.fileName}. Choose IGST, CGST and SGST above, or tax will be read as zero.
              </p>
            ) : null,
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField label="Ignore Differences Up To (₹)" value={amountTol} onChange={changeLimit(setAmountTol)} min={0} step={0.5} />
            <NumberField label="Or Up To (% of Invoice)" value={pctTol} onChange={changeLimit(setPctTol)} min={0} max={10} step={0.1} suffix="%" />
            <NumberField label="Dates May Differ By (Days)" value={dateWindow} onChange={changeLimit(setDateWindow)} min={0} max={30} />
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
              {running ? `Matching (${progress.percent}%)…` : "Match Invoices"}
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
            <DownloadExcelButton sheets={reportSheets} fileName="gstr2b-reconciliation-report.xlsx" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-[#e6f7ef]/80 p-4">
              <div className="text-xs font-medium text-[#00703d]">Matched</div>
              <div className="mt-1 font-heading text-2xl font-semibold text-ink">{result.summary.matchedCount}</div>
              <div className="text-xs text-muted">Tax: {formatINR(result.summary.matchedTaxTotal)}</div>
            </div>
            <div className="rounded-2xl bg-[#fef3c7]/80 p-4">
              <div className="text-xs font-medium text-[#92400e]">Amount Differs</div>
              <div className="mt-1 font-heading text-2xl font-semibold text-ink">{result.summary.mismatchCount}</div>
              <div className="text-xs text-muted">Tax difference: {formatINR(result.summary.mismatchDiffTotal)}</div>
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

          {result.summary.b2cIgnoredBooks + result.summary.b2cIgnoredPortal > 0 ? (
            <p className="text-sm text-muted">
              {result.summary.b2cIgnoredBooks + result.summary.b2cIgnoredPortal} row(s) without a supplier GSTIN were left out, because GSTR-2B covers only registered suppliers.
            </p>
          ) : null}

          {result.onlyInBooks.length && result.onlyIn2b.length && activeTab.startsWith("only") ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-[#e7eeff]/70 px-4 py-3 text-sm">
              <span>
                {pickedBook && pickedPortal
                  ? `Link ${pickedBook.invoiceNo} (books) with ${pickedPortal.invoiceNo} (2B)?${pickedBook.gstin === pickedPortal.gstin ? "" : " Their GSTINs are different, so check first."}`
                  : pickedBook
                    ? `${pickedBook.invoiceNo} selected. Now open Only in 2B and select its invoice.`
                    : pickedPortal
                      ? `${pickedPortal.invoiceNo} selected. Now open Only in Books and select its invoice.`
                      : "Same invoice in both lists? Select it here and in the other list to link the two."}
              </span>
              {pickedBook && pickedPortal ? (
                <button type="button" onClick={forceMatchSelected} className="min-h-[40px] rounded-full bg-brand px-5 text-sm font-semibold text-white">
                  Link These Two
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["matched", `Matched (${result.matched.length})`],
                  ["mismatched", `Amount Differs (${result.mismatched.length})`],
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
            <div className="relative w-full sm:w-auto">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by GSTIN, invoice, supplier..."
                aria-label="Filter results"
                className="h-10 w-full rounded-xl border border-[#e6e6e6] pr-3 pl-9 text-xs sm:w-72 outline-none focus:border-brand"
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
