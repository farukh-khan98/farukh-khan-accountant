"use client";

import { useMemo, useState } from "react";
import { DownloadIcon } from "@/components/common/Icons";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import DataTable, { type DataTableColumn } from "@/components/tools/result/DataTable";
import {
  buildZipArchive,
  fixDatesAndNumbersInTable,
  mergeTables,
  removeDuplicatesFromTable,
  sanitizeFileName,
  sanitizeSheetName,
  splitTableByColumn,
  trimAndCleanTextInTable,
  type CellScalar,
  type TabularDataset,
  type TextCaseMode,
} from "@/lib/tools/excel";
import {
  downloadXlsx,
  exportWorkbookToXlsxBlob,
  readSpreadsheetFile,
  triggerBlobDownload,
} from "@/lib/tools/spreadsheetIo";

export type ExcelToolMode = "merge" | "split" | "dedup" | "fix" | "clean";

export default function ExcelToolClient({ mode }: { mode: ExcelToolMode }) {
  const [datasets, setDatasets] = useState<TabularDataset[]>([]);
  const [selectedSheetIdx, setSelectedSheetIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Mode-specific options
  const [includeSourceCol, setIncludeSourceCol] = useState(true);
  const [splitCol, setSplitCol] = useState(0);
  const [splitExportFormat, setSplitExportFormat] = useState<"zip" | "sheets">("zip");
  const [dedupCols, setDedupCols] = useState<number[]>([0]);
  const [dedupKeep, setDedupKeep] = useState<"first" | "last">("first");
  const [dateCols, setDateCols] = useState<number[]>([]);
  const [numberCols, setNumberCols] = useState<number[]>([]);
  const [dayFirst, setDayFirst] = useState(true);
  const [cleanCols, setCleanCols] = useState<number[]>([]);
  const [caseMode, setCaseMode] = useState<TextCaseMode>("none");
  const [trimCollapse, setTrimCollapse] = useState(true);
  const [stripNonPrinting, setStripNonPrinting] = useState(true);

  const handleFiles = async (files: File[]) => {
    setError(null);
    setLoading(true);
    try {
      const loaded: TabularDataset[] = [];
      for (const f of files) {
        const sheets = await readSpreadsheetFile(f);
        if (mode === "merge") {
          if (sheets[0]) loaded.push({ ...sheets[0], name: f.name });
        } else {
          loaded.push(...sheets);
        }
      }
      setDatasets(loaded);
      setSelectedSheetIdx(0);
      if (loaded[0]) {
        const allCols = loaded[0].headers.map((_, i) => i);
        setSplitCol(0);
        setDedupCols([0]);
        setCleanCols(allCols);
        setDateCols([]);
        setNumberCols([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read file.");
    } finally {
      setLoading(false);
    }
  };

  const activeSheet = datasets[selectedSheetIdx] ?? datasets[0];

  const transformed = useMemo(() => {
    if (!datasets.length) return null;

    if (mode === "merge") {
      const res = mergeTables(datasets, { includeSourceColumn: includeSourceCol });
      return {
        headers: res.headers,
        rows: res.rows,
        summary: `Merged ${datasets.length} file(s) into ${res.totalRows.toLocaleString("en-IN")} row(s).`,
      };
    }

    if (!activeSheet) return null;

    if (mode === "split") {
      const groups = splitTableByColumn(activeSheet.headers, activeSheet.rows, splitCol);
      return {
        headers: activeSheet.headers,
        rows: activeSheet.rows,
        groups,
        summary: `Found ${groups.length} unique group(s) in column "${activeSheet.headers[splitCol] ?? ""}".`,
      };
    }

    if (mode === "dedup") {
      const res = removeDuplicatesFromTable(activeSheet.headers, activeSheet.rows, dedupCols, { keep: dedupKeep });
      return {
        headers: res.headers,
        rows: res.rows,
        summary: `Removed ${res.removedCount} duplicate row(s). Retained ${res.rows.length} of ${res.originalCount} rows.`,
      };
    }

    if (mode === "fix") {
      const res = fixDatesAndNumbersInTable(activeSheet.headers, activeSheet.rows, dateCols, numberCols, dayFirst);
      return {
        headers: res.headers,
        rows: res.rows,
        summary: `Converted ${res.datesFixed} date(s) and ${res.numbersFixed} number(s). ${res.unparsedCount} cell(s) left unchanged.`,
      };
    }

    const res = trimAndCleanTextInTable(activeSheet.headers, activeSheet.rows, cleanCols, {
      trimCollapse,
      stripNonPrinting,
      caseMode,
    });
    return {
      headers: res.headers,
      rows: res.rows,
      summary: `Cleaned ${res.cellsChanged.toLocaleString("en-IN")} text cell(s).`,
    };
  }, [
    datasets,
    activeSheet,
    mode,
    includeSourceCol,
    splitCol,
    dedupCols,
    dedupKeep,
    dateCols,
    numberCols,
    dayFirst,
    cleanCols,
    trimCollapse,
    stripNonPrinting,
    caseMode,
  ]);

  const handleDownload = async () => {
    if (!transformed) return;
    if (mode === "split" && "groups" in transformed && transformed.groups) {
      if (splitExportFormat === "sheets") {
        await downloadXlsx(
          transformed.groups.map((g, i) => ({
            name: sanitizeSheetName(g.groupKey, `Group_${i + 1}`),
            headers: g.headers,
            rows: g.rows,
          })),
          "split-by-column.xlsx",
        );
      } else {
        const zipEntries: Array<{ name: string; data: Uint8Array }> = [];
        for (let i = 0; i < transformed.groups.length; i++) {
          const g = transformed.groups[i];
          const blob = await exportWorkbookToXlsxBlob([{ name: "Sheet1", headers: g.headers, rows: g.rows }]);
          const buf = new Uint8Array(await blob.arrayBuffer());
          zipEntries.push({ name: `${sanitizeFileName(g.groupKey, `group-${i + 1}`)}.xlsx`, data: buf });
        }
        const zipBytes = buildZipArchive(zipEntries);
        triggerBlobDownload(new Blob([zipBytes.buffer as ArrayBuffer], { type: "application/zip" }), "split-excel-files.zip");
      }
      return;
    }

    await downloadXlsx([{ name: "Cleaned", headers: transformed.headers, rows: transformed.rows }], `excel-${mode}-output.xlsx`);
  };

  const toggleIndex = (list: number[], setList: (next: number[]) => void, idx: number) => {
    setList(list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx]);
  };

  const formatCell = (c: CellScalar): string => {
    if (c === null || c === undefined) return "";
    if (c instanceof Date) return c.toISOString().slice(0, 10);
    return String(c);
  };

  const previewColumns: DataTableColumn<CellScalar[]>[] = useMemo(() => {
    if (!transformed) return [];
    return transformed.headers.map((h, i) => ({
      key: `col-${i}`,
      label: h,
      render: (row) => <span className="text-xs">{formatCell(row[i])}</span>,
    }));
  }, [transformed]);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <FileDropzone
          label={mode === "merge" ? "Upload 2 or more Excel / CSV files to merge" : "Upload Excel (.xlsx) or CSV file"}
          accept=".xlsx,.csv"
          multiple={mode === "merge"}
          onFiles={handleFiles}
          selectedNames={datasets.map((d) => `${d.name} (${d.rows.length} rows)`)}
        />

        {loading ? <p className="mt-3 text-sm text-brand">Reading spreadsheet…</p> : null}
        {error ? (
          <p role="alert" className="mt-3 text-sm text-[#f83434]">
            {error}
          </p>
        ) : null}

        {datasets.length > 0 && activeSheet ? (
          <div className="mt-6 flex flex-col gap-4 border-t border-[#eceef2] pt-5">
            {mode !== "merge" && datasets.length > 1 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted uppercase">Worksheet:</span>
                {datasets.map((ds, i) => (
                  <button
                    key={`${ds.name}-${i}`}
                    type="button"
                    onClick={() => setSelectedSheetIdx(i)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                      selectedSheetIdx === i ? "bg-brand text-white" : "bg-canvas text-ink-black"
                    }`}
                  >
                    {ds.name} ({ds.rows.length})
                  </button>
                ))}
              </div>
            ) : null}

            {mode === "merge" ? (
              <label className="flex items-center gap-2.5 text-sm font-medium text-ink-black">
                <input
                  type="checkbox"
                  checked={includeSourceCol}
                  onChange={(e) => setIncludeSourceCol(e.target.checked)}
                  className="size-4 accent-brand"
                />
                <span>Include &ldquo;Source File&rdquo; column</span>
              </label>
            ) : null}

            {mode === "split" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-ink-black">Split by Column</label>
                  <select
                    value={splitCol}
                    onChange={(e) => setSplitCol(Number(e.target.value))}
                    className="h-11 rounded-xl border border-[#e6e6e6] px-3 text-sm"
                  >
                    {activeSheet.headers.map((h, i) => (
                      <option key={`${h}-${i}`} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-ink-black">Download Format</label>
                  <select
                    value={splitExportFormat}
                    onChange={(e) => setSplitExportFormat(e.target.value as "zip" | "sheets")}
                    className="h-11 rounded-xl border border-[#e6e6e6] px-3 text-sm"
                  >
                    <option value="zip">Separate .xlsx files (ZIP archive)</option>
                    <option value="sheets">Multiple tabs in one .xlsx</option>
                  </select>
                </div>
              </div>
            ) : null}

            {mode === "dedup" ? (
              <div className="flex flex-col gap-3">
                <span className="text-sm font-medium text-ink-black">Select columns that define a duplicate row:</span>
                <div className="flex flex-wrap gap-2">
                  {activeSheet.headers.map((h, i) => (
                    <button
                      key={`${h}-${i}`}
                      type="button"
                      onClick={() => toggleIndex(dedupCols, setDedupCols, i)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        dedupCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6] text-ink-black"
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <label className="flex items-center gap-1.5">
                    <input type="radio" checked={dedupKeep === "first"} onChange={() => setDedupKeep("first")} /> Keep First
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="radio" checked={dedupKeep === "last"} onChange={() => setDedupKeep("last")} /> Keep Last
                  </label>
                </div>
              </div>
            ) : null}

            {mode === "fix" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="text-sm font-medium text-ink-black">Date Columns</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeSheet.headers.map((h, i) => (
                      <button
                        key={`d-${h}-${i}`}
                        type="button"
                        onClick={() => toggleIndex(dateCols, setDateCols, i)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${
                          dateCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6]"
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={dayFirst} onChange={(e) => setDayFirst(e.target.checked)} />
                    <span>DD-MM-YYYY (Indian) order</span>
                  </label>
                </div>
                <div>
                  <span className="text-sm font-medium text-ink-black">Number / Currency Columns</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeSheet.headers.map((h, i) => (
                      <button
                        key={`n-${h}-${i}`}
                        type="button"
                        onClick={() => toggleIndex(numberCols, setNumberCols, i)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${
                          numberCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6]"
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {mode === "clean" ? (
              <div className="flex flex-col gap-3">
                <span className="text-sm font-medium text-ink-black">Columns to clean:</span>
                <div className="flex flex-wrap gap-2">
                  {activeSheet.headers.map((h, i) => (
                    <button
                      key={`c-${h}-${i}`}
                      type="button"
                      onClick={() => toggleIndex(cleanCols, setCleanCols, i)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        cleanCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6]"
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={trimCollapse} onChange={(e) => setTrimCollapse(e.target.checked)} /> Trim &amp; collapse spaces
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={stripNonPrinting} onChange={(e) => setStripNonPrinting(e.target.checked)} /> Remove non-printing chars
                  </label>
                  <select
                    value={caseMode}
                    onChange={(e) => setCaseMode(e.target.value as TextCaseMode)}
                    className="h-9 rounded-xl border border-[#e6e6e6] px-2.5 text-xs"
                  >
                    <option value="none">Keep existing case</option>
                    <option value="title">Title Case</option>
                    <option value="upper">UPPERCASE</option>
                    <option value="lower">lowercase</option>
                  </select>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {transformed ? (
        <div className="flex flex-col gap-4 rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-h4 text-ink">Result Preview (first 100 rows)</h2>
              <p className="text-sm font-medium text-brand">{transformed.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white"
            >
              <DownloadIcon />
              <span>{mode === "split" && splitExportFormat === "zip" ? "Download ZIP" : "Download .xlsx"}</span>
            </button>
          </div>
          <DataTable rows={transformed.rows.slice(0, 100)} columns={previewColumns} rowKey={(_, i) => String(i)} pageSize={50} />
        </div>
      ) : null}
    </div>
  );
}
