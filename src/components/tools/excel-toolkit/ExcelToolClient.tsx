"use client";

import { useMemo, useState } from "react";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import DataTable, { type DataTableColumn } from "@/components/tools/result/DataTable";
import DownloadExcelButton, { DownloadButton } from "@/components/tools/result/DownloadExcelButton";
import {
  buildZipArchive,
  cellText,
  fixDatesAndNumbersInTable,
  mergeTables,
  removeDuplicatesFromTable,
  sanitizeFileName,
  sanitizeSheetName,
  splitTableByColumn,
  suggestFixColumns,
  trimAndCleanTextInTable,
  type CellScalar,
  type TabularDataset,
  type TextCaseMode,
  uniqueNames,
} from "@/lib/tools/excel";
import {
  exportWorkbookToXlsxBlob,
  readSpreadsheetFile,
  triggerBlobDownload,
} from "@/lib/tools/spreadsheetIo";

interface LoadedTable extends TabularDataset {
  fileName: string;
  firstSheet: boolean;
}

export type ExcelToolMode = "merge" | "split" | "dedup" | "fix" | "clean";

const OUTPUT: Record<ExcelToolMode, { sheet: string; file: string }> = {
  merge: { sheet: "Merged", file: "merged-excel.xlsx" },
  split: { sheet: "Split", file: "split-by-column.xlsx" },
  dedup: { sheet: "Unique Rows", file: "duplicates-removed.xlsx" },
  fix: { sheet: "Fixed", file: "dates-numbers-fixed.xlsx" },
  clean: { sheet: "Cleaned", file: "text-cleaned.xlsx" },
};

export default function ExcelToolClient({ mode }: { mode: ExcelToolMode }) {
  const [datasets, setDatasets] = useState<LoadedTable[]>([]);
  const [selectedSheetIdx, setSelectedSheetIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Mode-specific options
  const [allSheets, setAllSheets] = useState(false);
  const [includeSourceCol, setIncludeSourceCol] = useState(true);
  const [splitCol, setSplitCol] = useState(0);
  const [splitExportFormat, setSplitExportFormat] = useState<"zip" | "sheets">("zip");
  const [dedupCols, setDedupCols] = useState<number[]>([0]);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [dedupKeep, setDedupKeep] = useState<"first" | "last">("first");
  const [dateCols, setDateCols] = useState<number[]>([]);
  const [numberCols, setNumberCols] = useState<number[]>([]);
  const [dayFirst, setDayFirst] = useState(true);
  const [cleanCols, setCleanCols] = useState<number[]>([]);
  const [caseMode, setCaseMode] = useState<TextCaseMode>("none");
  const [trimCollapse, setTrimCollapse] = useState(true);
  const [stripNonPrinting, setStripNonPrinting] = useState(true);

  const chooseSheet = (tables: LoadedTable[], idx: number) => {
    const { headers, rows } = tables[idx];
    const allCols = headers.map((_, i) => i);
    setSelectedSheetIdx(idx);
    setSplitCol(0);
    // Whole-row duplicates first: a single column such as Date would remove rows that are not duplicates
    setDedupCols(allCols);
    setCleanCols(allCols);
    const suggested = suggestFixColumns(headers, rows);
    setDateCols(suggested.dateColumns);
    setNumberCols(suggested.numberColumns);
  };

  const handleFiles = async (files: File[]) => {
    setError(null);
    setLoading(true);
    try {
      const loaded: LoadedTable[] = [];
      for (const f of files) {
        const sheets = (await readSpreadsheetFile(f)).filter((t) => t.rows.length > 0);
        loaded.push(...sheets.map((t, i) => ({ ...t, fileName: f.name, firstSheet: i === 0 })));
      }
      if (!loaded.length) {
        setError("No rows were found below the headings in this file.");
        return;
      }
      if (mode === "merge") {
        // Files can be added a few at a time; the same file again takes the place of the old one
        const names = new Set(loaded.map((t) => t.fileName));
        setDatasets((prev) => [...prev.filter((t) => !names.has(t.fileName)), ...loaded]);
      } else {
        setDatasets(loaded);
        chooseSheet(loaded, 0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "This file could not be read.");
    } finally {
      setLoading(false);
    }
  };

  const activeSheet = datasets[selectedSheetIdx] ?? datasets[0];
  const merging = useMemo(() => datasets.filter((d) => allSheets || d.firstSheet), [datasets, allSheets]);
  const fileCount = new Set(datasets.map((d) => d.fileName)).size;

  const transformed = useMemo(() => {
    if (!datasets.length) return null;

    if (mode === "merge") {
      if (merging.length < 2) return null;
      const named = merging.map((d) => ({ ...d, name: allSheets && d.name !== d.fileName ? `${d.fileName} - ${d.name}` : d.fileName }));
      const res = mergeTables(named, { includeSourceColumn: includeSourceCol });
      return {
        headers: res.headers,
        rows: res.rows,
        summary: `${merging.length} ${allSheets ? "sheets" : "files"} joined into ${res.totalRows.toLocaleString("en-IN")} rows.`,
      };
    }

    if (!activeSheet) return null;

    if (mode === "split") {
      const groups = splitTableByColumn(activeSheet.headers, activeSheet.rows, splitCol);
      return {
        headers: activeSheet.headers,
        rows: activeSheet.rows,
        groups,
        summary: `${groups.length} group(s) found in "${activeSheet.headers[splitCol] ?? ""}".`,
      };
    }

    if (mode === "dedup") {
      const res = removeDuplicatesFromTable(activeSheet.headers, activeSheet.rows, dedupCols, { keep: dedupKeep, caseSensitive });
      return {
        headers: res.headers,
        rows: res.rows,
        removed: res.removed,
        summary: dedupCols.length ? `${res.removedCount} duplicate row(s) removed. ${res.rows.length} of ${res.originalCount} rows kept.` : "Choose at least one column to find duplicates.",
      };
    }

    if (mode === "fix") {
      const res = fixDatesAndNumbersInTable(activeSheet.headers, activeSheet.rows, dateCols, numberCols, dayFirst);
      return {
        headers: res.headers,
        rows: res.rows,
        summary: `${res.datesFixed} date(s) and ${res.numbersFixed} number(s) fixed.${
          res.unparsedCount ? ` ${res.unparsedCount} cell(s) could not be read and stay as they were, such as: ${res.unparsedSamples.join(", ")}.` : ""
        }`,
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
      summary: `${res.cellsChanged.toLocaleString("en-IN")} cell(s) cleaned.`,
    };
  }, [
    datasets,
    merging,
    allSheets,
    caseSensitive,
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

  const groups = transformed && "groups" in transformed ? transformed.groups : undefined;
  const removed = transformed && "removed" in transformed ? transformed.removed : undefined;

  const outputSheets = () => {
    if (!transformed) return [];
    const { headers, rows } = transformed;
    if (groups) {
      const names = uniqueNames(groups.map((g, i) => sanitizeSheetName(g.groupKey, `Group ${i + 1}`)), 31);
      return groups.map((g, i) => ({ name: names[i], headers, rows: g.rows, moneyColumns: [] }));
    }
    return [
      { name: OUTPUT[mode].sheet, headers, rows, moneyColumns: [] },
      ...(removed?.length ? [{ name: "Removed Rows", headers, rows: removed, moneyColumns: [] }] : []),
    ];
  };

  const downloadZip = async () => {
    if (!groups) return;
    const names = uniqueNames(groups.map((g, i) => sanitizeFileName(g.groupKey, `group-${i + 1}`)), 80);
    const files: Array<{ name: string; data: Uint8Array }> = [];
    for (const [i, g] of groups.entries()) {
      const blob = await exportWorkbookToXlsxBlob([{ name: "Sheet1", headers: g.headers, rows: g.rows, moneyColumns: [] }]);
      files.push({ name: `${names[i]}.xlsx`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    triggerBlobDownload(new Blob([buildZipArchive(files).buffer as ArrayBuffer], { type: "application/zip" }), "split-excel-files.zip");
  };

  const toggleIndex = (list: number[], setList: (next: number[]) => void, idx: number) => {
    setList(list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx]);
  };

  const previewColumns: DataTableColumn<CellScalar[]>[] = useMemo(() => {
    if (!transformed) return [];
    return transformed.headers.map((h, i) => ({
      key: `col-${i}`,
      label: h,
      render: (row) => <span className="text-xs whitespace-nowrap">{cellText(row[i])}</span>,
    }));
  }, [transformed]);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <FileDropzone
          label={mode === "merge" ? "Upload 2 or more Excel or CSV files" : "Upload an Excel or CSV file"}
          accept=".xlsx,.csv"
          multiple={mode === "merge"}
          onFiles={handleFiles}
          selectedNames={(mode === "merge" ? merging : datasets).map((d) => `${d.name === d.fileName || mode === "merge" ? d.fileName : d.name} (${d.rows.length} rows)`)}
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
                <span className="text-xs font-semibold text-muted uppercase">Sheet:</span>
                {datasets.map((ds, i) => (
                  <button
                    key={`${ds.name}-${i}`}
                    type="button"
                    onClick={() => chooseSheet(datasets, i)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                      selectedSheetIdx === i ? "bg-brand text-white" : "bg-canvas text-ink-black"
                    }`}
                  >
                    {ds.name} ({ds.rows.length})
                  </button>
                ))}
              </div>
            ) : null}

            {mode !== "merge" && activeSheet.skippedRows ? (
              <p className="text-sm text-muted">
                Headings were found in row {activeSheet.skippedRows + 1}. The {activeSheet.skippedRows} title row(s) above are left out.
              </p>
            ) : null}

            {mode === "merge" ? (
              <div className="flex flex-col gap-3">
                {merging.length < 2 ? (
                  <p className="rounded-xl bg-[#fef3c7]/70 px-4 py-2.5 text-sm text-[#92400e]">Add at least one more file to join with this one.</p>
                ) : null}
                <label className="flex items-center gap-2.5 text-sm font-medium text-ink-black">
                  <input
                    type="checkbox"
                    checked={includeSourceCol}
                    onChange={(e) => setIncludeSourceCol(e.target.checked)}
                  />
                  <span>Add a column that says which file each row came from</span>
                </label>
                {datasets.some((d) => !d.firstSheet) ? (
                  <label className="flex items-center gap-2.5 text-sm font-medium text-ink-black">
                    <input type="checkbox" checked={allSheets} onChange={(e) => setAllSheets(e.target.checked)} />
                    <span>Join every sheet, not just the first sheet of each file</span>
                  </label>
                ) : null}
                <button type="button" onClick={() => setDatasets([])} className="self-start text-sm font-medium text-[#f83434] underline">
                  Remove {fileCount > 1 ? `all ${fileCount} files` : "this file"}
                </button>
              </div>
            ) : null}

            {mode === "split" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="split-column" className="text-sm font-medium text-ink-black">Make One File For Each</label>
                  <select
                    id="split-column"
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
                  <label htmlFor="split-format" className="text-sm font-medium text-ink-black">Download As</label>
                  <select
                    id="split-format"
                    value={splitExportFormat}
                    onChange={(e) => setSplitExportFormat(e.target.value as "zip" | "sheets")}
                    className="h-11 rounded-xl border border-[#e6e6e6] px-3 text-sm"
                  >
                    <option value="zip">Separate Excel files (in one ZIP)</option>
                    <option value="sheets">One Excel file with a sheet for each</option>
                  </select>
                </div>
              </div>
            ) : null}

            {mode === "dedup" ? (
              <div className="flex flex-col gap-3">
                <span className="text-sm font-medium text-ink-black">Rows are duplicates when these columns are the same:</span>
                <div className="flex flex-wrap gap-2">
                  {activeSheet.headers.map((h, i) => (
                    <button
                      key={`${h}-${i}`}
                      type="button"
                      aria-pressed={dedupCols.includes(i)}
                      onClick={() => toggleIndex(dedupCols, setDedupCols, i)}
                      className={`min-h-[36px] rounded-full border px-3.5 text-sm font-medium ${
                        dedupCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6] text-ink-black"
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex min-h-[32px] items-center gap-2.5 font-medium text-ink-black">
                    <input type="radio" name="keep-row" checked={dedupKeep === "first"} onChange={() => setDedupKeep("first")} /> Keep the first
                  </label>
                  <label className="flex min-h-[32px] items-center gap-2.5 font-medium text-ink-black">
                    <input type="radio" name="keep-row" checked={dedupKeep === "last"} onChange={() => setDedupKeep("last")} /> Keep the last
                  </label>
                  <label className="flex min-h-[32px] items-center gap-2.5 font-medium text-ink-black">
                    <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} /> Treat ABC and abc as different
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
                        onClick={() => {
                          toggleIndex(dateCols, setDateCols, i);
                          setNumberCols((prev) => prev.filter((c) => c !== i));
                        }}
                        className={`min-h-[36px] rounded-full border px-3.5 text-sm font-medium ${
                          dateCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6]"
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                  <label className="mt-3 flex items-center gap-2.5 text-sm font-medium text-ink-black">
                    <input type="checkbox" checked={dayFirst} onChange={(e) => setDayFirst(e.target.checked)} />
                    <span>Day comes first (DD-MM-YYYY)</span>
                  </label>
                </div>
                <div>
                  <span className="text-sm font-medium text-ink-black">Number / Amount Columns</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeSheet.headers.map((h, i) => (
                      <button
                        key={`n-${h}-${i}`}
                        type="button"
                        onClick={() => {
                          toggleIndex(numberCols, setNumberCols, i);
                          setDateCols((prev) => prev.filter((c) => c !== i));
                        }}
                        className={`min-h-[36px] rounded-full border px-3.5 text-sm font-medium ${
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
                      aria-pressed={cleanCols.includes(i)}
                      onClick={() => toggleIndex(cleanCols, setCleanCols, i)}
                      className={`min-h-[36px] rounded-full border px-3.5 text-sm font-medium ${
                        cleanCols.includes(i) ? "border-brand bg-[#e7eeff] text-brand" : "border-[#e6e6e6]"
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex min-h-[32px] items-center gap-2.5 font-medium text-ink-black">
                    <input type="checkbox" checked={trimCollapse} onChange={(e) => setTrimCollapse(e.target.checked)} /> Remove extra spaces
                  </label>
                  <label className="flex min-h-[32px] items-center gap-2.5 font-medium text-ink-black">
                    <input type="checkbox" checked={stripNonPrinting} onChange={(e) => setStripNonPrinting(e.target.checked)} /> Remove hidden characters
                  </label>
                  <select
                    aria-label="Capital or small letters"
                    value={caseMode}
                    onChange={(e) => setCaseMode(e.target.value as TextCaseMode)}
                    className="h-9 rounded-xl border border-[#e6e6e6] px-2.5 text-xs"
                  >
                    <option value="none">Keep letters as they are</option>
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
              <h2 className="text-h4 text-ink">Result</h2>
              <p className="text-sm font-medium text-brand">{transformed.summary}</p>
            </div>
            {groups && splitExportFormat === "zip" ? (
              <DownloadButton label={`Download ${groups.length} Files (ZIP)`} onDownload={downloadZip} />
            ) : (
              <DownloadExcelButton sheets={outputSheets} fileName={OUTPUT[mode].file} />
            )}
          </div>
          {groups ? (
            <ul className="flex max-h-[180px] flex-wrap gap-2 overflow-auto text-sm">
              {groups.map((g) => (
                <li key={g.groupKey} className="rounded-full bg-canvas px-3.5 py-1.5">
                  {g.groupKey}: <strong>{g.rows.length}</strong>
                </li>
              ))}
            </ul>
          ) : null}
          {removed?.length ? <p className="text-sm text-muted">The Excel file also has a &ldquo;Removed Rows&rdquo; sheet, so you can check what was taken out.</p> : null}
          {transformed.rows.length > 100 ? <p className="text-sm text-muted">Showing the first 100 rows. The download has all of them.</p> : null}
          <DataTable rows={transformed.rows.slice(0, 100)} columns={previewColumns} rowKey={(_, i) => String(i)} pageSize={50} />
        </div>
      ) : null}
    </div>
  );
}
