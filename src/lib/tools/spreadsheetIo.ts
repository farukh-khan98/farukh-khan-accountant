import { type CellScalar, findHeaderRow, type TabularDataset } from "./excel";

/**
 * Dynamic-imported browser spreadsheet readers and writers.
 * Libraries load only when the user picks or exports a file.
 */

const OLD_EXCEL = "This is an old-style Excel file (.xls). Open it in Excel or Google Sheets, save it as .xlsx, and upload that file.";

/** Every sheet as plain rows. Looks at the content, not the name: banks often send text or web pages named ".xls". */
export async function readRawSpreadsheetGrid(file: File): Promise<{ sheetName: string; grid: CellScalar[][] }[]> {
  const start = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (start[0] === 0xd0 && start[1] === 0xcf) throw new Error(OLD_EXCEL);

  if (start[0] !== 0x50 || start[1] !== 0x4b) {
    const text = await file.text();
    if (/^\s*(<\?xml|<!doctype|<html|<table)/i.test(text)) throw new Error(OLD_EXCEL);
    const Papa = (await import("papaparse")).default;
    const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
    // ="00123" is how some banks keep a number as text
    const grid = (parsed.data || []).map((row) => row.map((c) => c?.replace(/^="(.*)"$/, "$1") ?? null));
    return [{ sheetName: "Sheet1", grid }];
  }

  const readXlsxFile = (await import("read-excel-file/browser")).default;
  try {
    const sheets = await readXlsxFile(file);
    return sheets.map((s) => ({ sheetName: s.sheet || "Sheet1", grid: s.data as CellScalar[][] }));
  } catch {
    throw new Error("This Excel file could not be read. If it has a password, remove it, save the file again and upload that.");
  }
}

/** Every sheet as a table: finds the heading row below any title lines and leaves out blank rows. */
export async function readSpreadsheetFile(file: File): Promise<TabularDataset[]> {
  const isText = !/\.xlsx$/i.test(file.name);
  const sheets = await readRawSpreadsheetGrid(file);
  return sheets
    .map(({ sheetName, grid }) => {
      const top = findHeaderRow(grid);
      const rows = grid.slice(top + 1).filter((r) => r.some((c) => c !== null && String(c).trim() !== ""));
      const width = rows.reduce((n, r) => Math.max(n, r.length), grid[top]?.length ?? 0);
      return {
        name: isText && sheetName === "Sheet1" ? file.name : sheetName,
        headers: Array.from({ length: width }, (_, i) => String(grid[top]?.[i] ?? "").trim() || `Column ${i + 1}`),
        // Text files hold no real numbers; read plain ones the way Excel does, but keep long IDs and leading zeros as text
        rows: isText ? rows.map((r) => r.map((c) => (typeof c === "string" && /^-?(0|[1-9]\d{0,10})(\.\d+)?$/.test(c) ? Number(c) : c))) : rows,
        skippedRows: top,
      };
    })
    .filter((t) => t.headers.length > 0);
}

export interface SheetExport {
  name: string;
  headers: string[];
  rows: CellScalar[][];
  /** Set for a sheet people read as it is: these columns (from 0) show commas and paise, and every column fits its text. */
  moneyColumns?: number[];
  /** Rows (from 0, below the headings) in bold, such as a grand total. */
  boldRows?: number[];
}

/** 5,00,000.00 with Indian commas, whatever region the reader's Excel is set to. */
const MONEY_FORMAT = "[>=10000000]##\\,##\\,##\\,##0.00;[>=100000]##\\,##\\,##0.00;##,##0.00";

function toWriteCell(val: CellScalar) {
  if (val === null || val === undefined || val === "") return { type: String, value: "" };
  if (val instanceof Date) return { type: Date, value: val, format: "dd-mm-yyyy" };
  if (typeof val === "number") return { type: Number, value: val };
  if (typeof val === "boolean") return { type: Boolean, value: val };
  return { type: String, value: String(val) };
}

export async function exportWorkbookToXlsxBlob(
  sheets: SheetExport[],
): Promise<Blob> {
  const writeXlsxFile = (await import("write-excel-file/browser")).default;
  const formattedSheets = sheets.map((s) => ({
    sheet: s.name.replace(/[\\/?*[\]:]/g, "_").slice(0, 31) || "Sheet1",
    data: [
      s.headers.map((h, i) => ({ type: String, value: h, fontWeight: "bold" as const, ...(s.moneyColumns?.includes(i) && { align: "right" as const }) })),
      ...s.rows.map((r, n) =>
        r.map((val, i) => ({
          ...(typeof val === "number" && s.moneyColumns?.includes(i) ? { type: Number, value: val, format: MONEY_FORMAT } : toWriteCell(val)),
          ...(s.boldRows?.includes(n) && { fontWeight: "bold" as const }),
        })),
      ),
    ],
    ...(s.moneyColumns && {
      stickyRowsCount: 1,
      columns: s.headers.map((h, i) => ({
        width: 3 + Math.min(60, s.rows.reduce((n, r) => Math.max(n, s.moneyColumns?.includes(i) ? 14 : r[i] instanceof Date ? 10 : String(r[i] ?? "").length), h.length)),
      })),
    }),
  }));
  return writeXlsxFile(formattedSheets).toBlob();
}

export async function downloadXlsx(
  sheets: SheetExport[],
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
  // The leading mark lets Excel read ₹ and Hindi correctly
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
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
