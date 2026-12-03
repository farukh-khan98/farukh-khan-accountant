import type { CellScalar, TabularDataset } from "./excel";

/**
 * Dynamic-imported browser spreadsheet readers and writers.
 * Libraries load only when the user picks or exports a file.
 */

export async function readSpreadsheetFile(file: File): Promise<TabularDataset[]> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    const Papa = (await import("papaparse")).default;
    const text = await file.text();
    const parsed = Papa.parse<string[]>(text, {
      skipEmptyLines: "greedy",
    });
    const grid = (parsed.data || []).map((row) => row.map((cell) => (cell === undefined ? null : cell)));
    const headers = (grid[0] ?? []).map((c, idx) => String(c ?? "").trim() || `Column ${idx + 1}`);
    const rows = grid.slice(1);
    return [{ name: file.name, headers, rows }];
  }

  const readXlsxFile = (await import("read-excel-file/browser")).default;
  const sheets = await readXlsxFile(file);
  return sheets.map((sheet) => {
    const grid = sheet.data as CellScalar[][];
    const headers = (grid[0] ?? []).map((c, idx) => String(c ?? "").trim() || `Column ${idx + 1}`);
    const rows = grid.slice(1);
    return { name: sheet.sheet || "Sheet1", headers, rows };
  });
}

export async function readRawSpreadsheetGrid(file: File): Promise<{ sheetName: string; grid: CellScalar[][] }[]> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    const Papa = (await import("papaparse")).default;
    const text = await file.text();
    const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
    const grid = (parsed.data || []).map((row) => row.map((c) => (c === undefined ? null : c)));
    return [{ sheetName: "Sheet1", grid }];
  }

  const readXlsxFile = (await import("read-excel-file/browser")).default;
  const sheets = await readXlsxFile(file);
  return sheets.map((s) => ({
    sheetName: s.sheet || "Sheet1",
    grid: s.data as CellScalar[][],
  }));
}

function toWriteCell(val: CellScalar) {
  if (val === null || val === undefined || val === "") return { type: String, value: "" };
  if (val instanceof Date) return { type: Date, value: val, format: "dd-mm-yyyy" };
  if (typeof val === "number") return { type: Number, value: val };
  if (typeof val === "boolean") return { type: Boolean, value: val };
  return { type: String, value: String(val) };
}

export async function exportWorkbookToXlsxBlob(
  sheets: Array<{ name: string; headers: string[]; rows: CellScalar[][] }>,
): Promise<Blob> {
  const writeXlsxFile = (await import("write-excel-file/browser")).default;
  const formattedSheets = sheets.map((s) => ({
    sheet: s.name.replace(/[\\/?*[\]:]/g, "_").slice(0, 31) || "Sheet1",
    data: [
      s.headers.map((h) => ({ type: String, value: h, fontWeight: "bold" as const })),
      ...s.rows.map((r) => r.map(toWriteCell)),
    ],
  }));
  return writeXlsxFile(formattedSheets).toBlob();
}

export async function downloadXlsx(
  sheets: Array<{ name: string; headers: string[]; rows: CellScalar[][] }>,
  fileName: string,
) {
  const blob = await exportWorkbookToXlsxBlob(sheets);
  triggerBlobDownload(blob, fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`);
}

export async function downloadCsv(headers: string[], rows: CellScalar[][], fileName: string) {
  const Papa = (await import("papaparse")).default;
  const csv = Papa.unparse({
    fields: headers,
    data: rows.map((r) =>
      r.map((c) => {
        if (c instanceof Date) return c.toISOString().slice(0, 10);
        return c ?? "";
      }),
    ),
  });
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerBlobDownload(blob, fileName.endsWith(".csv") ? fileName : `${fileName}.csv`);
}

export function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
