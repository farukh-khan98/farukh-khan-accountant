/**
 * T11: Pure Excel/CSV table transformation helpers + zero-dependency STORE ZIP builder.
 */

export type CellScalar = string | number | boolean | Date | null;
export type TableGrid = CellScalar[][];

export interface TabularDataset {
  name: string;
  headers: string[];
  rows: CellScalar[][];
  /** title lines above the headings that are not part of the table */
  skippedRows?: number;
}

const isBlank = (c: CellScalar | undefined) => c === null || c === undefined || String(c).trim() === "";

/** 01-04-2026 for a date, plain text for anything else. */
export function cellText(c: CellScalar | undefined): string {
  if (c === null || c === undefined) return "";
  if (!(c instanceof Date)) return String(c);
  return c.toISOString().slice(0, 10).split("-").reverse().join("-");
}

/** The first row about as wide as the table itself; company names and report titles above it fill only a cell or two. */
export function findHeaderRow(grid: CellScalar[][]): number {
  const filled = grid.slice(0, 60).map((r) => r.filter((c) => !isBlank(c)).length);
  const width = Math.max(0, ...filled);
  return Math.max(0, filled.findIndex((n) => n > 0 && n >= width * 0.7));
}

/** Keeps names apart when shortening or replacing characters would make two of them the same. */
export function uniqueNames(names: string[], maxLength: number): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let next = name.slice(0, maxLength);
    for (let i = 2; used.has(next.toLowerCase()); i++) next = `${name.slice(0, maxLength - String(i).length - 3)} (${i})`;
    used.add(next.toLowerCase());
    return next;
  });
}

export function sanitizeSheetName(name: string, fallback = "Sheet"): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, "_").replace(/^'+|'+$/g, "").trim().slice(0, 31);
  return cleaned || fallback;
}

export function sanitizeFileName(name: string, fallback = "export"): string {
  const cleaned = name.replace(/[\\/?*[\]:"<>|]/g, "_").trim().slice(0, 80);
  return cleaned || fallback;
}

export function mergeTables(
  datasets: TabularDataset[],
  options: { includeSourceColumn?: boolean } = {},
): { headers: string[]; rows: CellScalar[][]; totalRows: number } {
  const includeSource = Boolean(options.includeSourceColumn);
  // "Amount", "amount " and "AMOUNT" are one column; a heading used twice in a file stays two columns
  const keysOf = (headers: string[]) => {
    const count = new Map<string, number>();
    return headers.map((h) => {
      const base = h.trim().replace(/\s+/g, " ").toLowerCase();
      const nth = (count.get(base) ?? 0) + 1;
      count.set(base, nth);
      return `${base}#${nth}`;
    });
  };
  const keys = datasets.map((ds) => keysOf(ds.headers));
  const position = new Map<string, number>();
  const headers: string[] = [];
  datasets.forEach((ds, d) =>
    ds.headers.forEach((h, i) => {
      if (position.has(keys[d][i])) return;
      position.set(keys[d][i], headers.length);
      headers.push(h);
    }),
  );

  const rows = datasets.flatMap((ds, d) =>
    ds.rows.map((row) => {
      const out = new Array<CellScalar>(headers.length).fill(null);
      keys[d].forEach((k, i) => (out[position.get(k)!] = row[i] ?? null));
      return includeSource ? [ds.name, ...out] : out;
    }),
  );
  return { headers: includeSource ? ["Source File", ...headers] : headers, rows, totalRows: rows.length };
}

export function splitTableByColumn(
  headers: string[],
  rows: CellScalar[][],
  columnIndex: number,
): Array<{ groupKey: string; headers: string[]; rows: CellScalar[][] }> {
  const groups = new Map<string, { label: string; rows: CellScalar[][] }>();

  for (const row of rows) {
    const label = cellText(row[columnIndex]).trim().replace(/\s+/g, " ") || "Blank";
    const group = groups.get(label.toLowerCase());
    if (group) group.rows.push(row);
    else groups.set(label.toLowerCase(), { label, rows: [row] });
  }

  return Array.from(groups.values(), (g) => ({ groupKey: g.label, headers, rows: g.rows }));
}

export function removeDuplicatesFromTable(
  headers: string[],
  rows: CellScalar[][],
  keyColumns: number[],
  options: { keep: "first" | "last"; caseSensitive?: boolean; trimSpaces?: boolean },
): { headers: string[]; rows: CellScalar[][]; removed: CellScalar[][]; removedCount: number; originalCount: number } {
  if (!keyColumns.length) {
    return { headers, rows, removed: [], removedCount: 0, originalCount: rows.length };
  }
  const { keep, caseSensitive = false, trimSpaces = true } = options;

  const makeKey = (row: CellScalar[]) =>
    keyColumns
      .map((c) => {
        let s = row[c] === null || row[c] === undefined ? "" : String(row[c]);
        if (trimSpaces) s = s.replace(/\s+/g, " ").trim();
        if (!caseSensitive) s = s.toLowerCase();
        return s;
      })
      .join("\u0001");

  const indicesToKeep = new Set<number>();
  const seen = new Set<string>();
  const order = rows.map((_, i) => i);
  if (keep === "last") order.reverse();
  for (const idx of order) {
    // Rows with nothing in the chosen columns are not duplicates of each other
    if (keyColumns.every((c) => isBlank(rows[idx][c]))) indicesToKeep.add(idx);
    else {
      const k = makeKey(rows[idx]);
      if (seen.has(k)) continue;
      seen.add(k);
      indicesToKeep.add(idx);
    }
  }

  const keptRows = rows.filter((_, idx) => indicesToKeep.has(idx));
  return {
    headers,
    rows: keptRows,
    removed: rows.filter((_, idx) => !indicesToKeep.has(idx)),
    removedCount: rows.length - keptRows.length,
    originalCount: rows.length,
  };
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

/** The first heading that fits the most specific pattern; `skip` rules out look-alikes such as "IGST rate" for IGST. */
export function findColumn(headers: string[], patterns: RegExp[], skip?: RegExp): number | null {
  const norm = headers.map((h) => h.toLowerCase().replace(/\s+/g, " ").trim());
  for (const re of patterns) {
    const i = norm.findIndex((h) => re.test(h) && !skip?.test(h));
    if (i >= 0) return i;
  }
  return null;
}

export function parseFlexibleDate(val: CellScalar, dayFirst = true): Date | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return new Date(Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate()));
  }
  if (typeof val === "number" && Number.isFinite(val) && val > 20000 && val < 90000) {
    // Excel serial date (epoch 1899-12-30)
    const utcMs = Date.UTC(1899, 11, 30) + Math.round(val) * 86_400_000;
    const d = new Date(utcMs);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  // A time after the date ("01/04/2026 10:15:00") is ignored
  const s = String(val ?? "").trim().replace(/[\sT]+\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?\s*([ap]\.?m\.?)?(Z|[+-]\d{2}:?\d{2})?$/i, "");
  if (!s) return null;

  // YYYY-MM-DD
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt : null;
  }

  // DD-Mon-YYYY or DD Mon YYYY
  const monMatch = s.match(/^(\d{1,2})[-/\s]([A-Za-z]{3,})[-/\s](\d{2,4})$/);
  if (monMatch) {
    const d = Number(monMatch[1]);
    const m = MONTH_MAP[monMatch[2].slice(0, 3).toLowerCase()];
    let y = Number(monMatch[3]);
    if (y < 100) y += 2000;
    if (!m) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt : null;
  }

  // DD-MM-YYYY or MM-DD-YYYY
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmy) {
    const a = Number(dmy[1]);
    const b = Number(dmy[2]);
    let y = Number(dmy[3]);
    if (y < 100) y += 2000;
    const day = dayFirst ? a : b;
    const month = dayFirst ? b : a;
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(Date.UTC(y, month - 1, day));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day ? dt : null;
  }

  return null;
}

export function parseFlexibleNumber(val: CellScalar): number | null {
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  if (typeof val !== "string") return null;
  let s = val.trim();
  if (!s) return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1).trim();
  }
  // Also reads 500/- and 500- (minus at the end)
  s = s.replace(/[₹,\s]/g, "").replace(/^([-+]?)(INR|RS\.?)/i, "$1").replace(/\/-$/, "").replace(/^([\d.]+)-$/, "-$1");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const num = Number(s);
  if (!Number.isFinite(num)) return null;
  return negative ? -Math.abs(num) : num;
}

export function fixDatesAndNumbersInTable(
  headers: string[],
  rows: CellScalar[][],
  dateColumns: number[],
  numberColumns: number[],
  dayFirst = true,
): { headers: string[]; rows: CellScalar[][]; datesFixed: number; numbersFixed: number; unparsedCount: number; unparsedSamples: string[] } {
  const dateSet = new Set(dateColumns);
  const numSet = new Set(numberColumns);
  let datesFixed = 0;
  let numbersFixed = 0;
  let unparsedCount = 0;
  const unparsedSamples = new Set<string>();
  const skip = (cell: CellScalar) => {
    unparsedCount += 1;
    if (unparsedSamples.size < 5) unparsedSamples.add(String(cell));
    return cell;
  };

  const nextRows = rows.map((row) =>
    row.map((cell, colIdx) => {
      if (cell === null || cell === undefined || String(cell).trim() === "") return cell;
      if (dateSet.has(colIdx)) {
        if (cell instanceof Date) return cell;
        const serial = typeof cell === "string" && /^\d{5}$/.test(cell.trim()) ? Number(cell) : cell;
        const parsed = parseFlexibleDate(serial, dayFirst);
        if (!parsed) return skip(cell);
        datesFixed += 1;
        return parsed;
      }
      if (numSet.has(colIdx)) {
        const parsed = parseFlexibleNumber(cell);
        if (parsed !== null) {
          if (typeof cell !== "number") numbersFixed += 1;
          return parsed;
        }
        return skip(cell);
      }
      return cell;
    }),
  );

  return { headers, rows: nextRows, datesFixed, numbersFixed, unparsedCount, unparsedSamples: [...unparsedSamples] };
}

/** Columns that hold dates or amounts written as text, so the Fix tool can start with them selected. */
export function suggestFixColumns(headers: string[], rows: CellScalar[][]): { dateColumns: number[]; numberColumns: number[] } {
  const dateColumns: number[] = [];
  const numberColumns: number[] = [];
  headers.forEach((h, i) => {
    const text = rows.slice(0, 300).map((r) => r[i]).filter((c): c is string => typeof c === "string" && c.trim() !== "");
    const most = (test: (c: string) => boolean) => text.length > 0 && text.filter(test).length >= text.length * 0.6;
    if (most((c) => parseFlexibleDate(c, true) !== null || parseFlexibleDate(c, false) !== null)) dateColumns.push(i);
    // Phone, account and invoice numbers must stay text
    else if (most((c) => parseFlexibleNumber(c) !== null) && !/\b(no|num|number|id|code|pin|phone|mobile|contact|a\/c|account|hsn|sac|ref|utr|cheque|chq|gstin|pan|aadhaar)\b/i.test(h)) numberColumns.push(i);
  });
  return { dateColumns, numberColumns };
}

export type TextCaseMode = "none" | "title" | "upper" | "lower";

export function trimAndCleanTextInTable(
  headers: string[],
  rows: CellScalar[][],
  targetColumns: number[],
  options: { trimCollapse?: boolean; stripNonPrinting?: boolean; caseMode?: TextCaseMode },
): { headers: string[]; rows: CellScalar[][]; cellsChanged: number } {
  const { trimCollapse = true, stripNonPrinting = true, caseMode = "none" } = options;
  const targetSet = new Set(targetColumns);
  let cellsChanged = 0;

  const toTitleCase = (str: string) =>
    str
      .toLowerCase()
      .replace(/(^|[\s(/&.-])\p{Ll}/gu, (ch) => ch.toUpperCase());

  const nextRows = rows.map((row) =>
    row.map((cell, colIdx) => {
      if (!targetSet.has(colIdx) || typeof cell !== "string") return cell;
      let next = cell;
      if (stripNonPrinting) {
        // Invisible marks go; tabs, line breaks and web-page spaces become a normal space
        next = next.replace(/[\u200B\u2060\uFEFF\u00AD]/g, "").replace(/[\u0000-\u001F\u007F\u00A0]/g, " ");
      }
      if (trimCollapse) {
        next = next.replace(/\s+/g, " ").trim();
      }
      if (caseMode === "upper") next = next.toUpperCase();
      else if (caseMode === "lower") next = next.toLowerCase();
      else if (caseMode === "title") next = toTitleCase(next);

      if (next !== cell) cellsChanged += 1;
      return next;
    }),
  );

  return { headers, rows: nextRows, cellsChanged };
}

/* ---------- Pure-TS Uncompressed (STORE) ZIP Archive Builder ---------- */

const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(files: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x21, true); // 1 January 1980, as ZIP has no "no date"
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x21, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}
