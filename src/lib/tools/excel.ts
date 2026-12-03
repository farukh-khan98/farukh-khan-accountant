/**
 * T11: Pure Excel/CSV table transformation helpers + zero-dependency STORE ZIP builder.
 */

export type CellScalar = string | number | boolean | Date | null;
export type TableGrid = CellScalar[][];

export interface TabularDataset {
  name: string;
  headers: string[];
  rows: CellScalar[][];
}

export function sanitizeSheetName(name: string, fallback = "Sheet"): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, "_").trim().slice(0, 31);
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
  const headerSet: string[] = [];
  const seen = new Set<string>();

  for (const ds of datasets) {
    for (const h of ds.headers) {
      const key = h || "Column";
      if (!seen.has(key)) {
        seen.add(key);
        headerSet.push(key);
      }
    }
  }

  const finalHeaders = includeSource ? ["Source File", ...headerSet] : headerSet;
  const rows: CellScalar[][] = [];

  for (const ds of datasets) {
    const colIndexByHeader = new Map<string, number>();
    ds.headers.forEach((h, idx) => {
      if (!colIndexByHeader.has(h)) colIndexByHeader.set(h, idx);
    });

    for (const row of ds.rows) {
      const outRow: CellScalar[] = [];
      if (includeSource) outRow.push(ds.name);
      for (const h of headerSet) {
        const idx = colIndexByHeader.get(h);
        outRow.push(idx !== undefined ? (row[idx] ?? null) : null);
      }
      rows.push(outRow);
    }
  }

  return { headers: finalHeaders, rows, totalRows: rows.length };
}

export function splitTableByColumn(
  headers: string[],
  rows: CellScalar[][],
  columnIndex: number,
): Array<{ groupKey: string; headers: string[]; rows: CellScalar[][] }> {
  const groups = new Map<string, CellScalar[][]>();

  for (const row of rows) {
    const raw = row[columnIndex];
    const key = raw === null || raw === undefined || String(raw).trim() === "" ? "Blank" : String(raw).trim();
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }

  return Array.from(groups.entries()).map(([groupKey, groupRows]) => ({
    groupKey,
    headers,
    rows: groupRows,
  }));
}

export function removeDuplicatesFromTable(
  headers: string[],
  rows: CellScalar[][],
  keyColumns: number[],
  options: { keep: "first" | "last"; caseSensitive?: boolean; trimSpaces?: boolean },
): { headers: string[]; rows: CellScalar[][]; removedCount: number; originalCount: number } {
  if (!keyColumns.length) {
    return { headers, rows, removedCount: 0, originalCount: rows.length };
  }
  const { keep, caseSensitive = false, trimSpaces = true } = options;

  const makeKey = (row: CellScalar[]) =>
    keyColumns
      .map((c) => {
        let s = row[c] === null || row[c] === undefined ? "" : String(row[c]);
        if (trimSpaces) s = s.trim();
        if (!caseSensitive) s = s.toLowerCase();
        return s;
      })
      .join("\u0001");

  const indicesToKeep = new Set<number>();
  const seen = new Map<string, number>();

  if (keep === "first") {
    rows.forEach((row, idx) => {
      const k = makeKey(row);
      if (!seen.has(k)) {
        seen.set(k, idx);
        indicesToKeep.add(idx);
      }
    });
  } else {
    for (let idx = rows.length - 1; idx >= 0; idx--) {
      const k = makeKey(rows[idx]);
      if (!seen.has(k)) {
        seen.set(k, idx);
        indicesToKeep.add(idx);
      }
    }
  }

  const keptRows = rows.filter((_, idx) => indicesToKeep.has(idx));
  return {
    headers,
    rows: keptRows,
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
  const s = String(val ?? "").trim();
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
  s = s.replace(/[₹,\s]/g, "").replace(/^(INR|RS\.?)/i, "").trim();
  if (!s || !/^-?\d+(\.\d+)?$/.test(s)) return null;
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
): { headers: string[]; rows: CellScalar[][]; datesFixed: number; numbersFixed: number; unparsedCount: number } {
  const dateSet = new Set(dateColumns);
  const numSet = new Set(numberColumns);
  let datesFixed = 0;
  let numbersFixed = 0;
  let unparsedCount = 0;

  const nextRows = rows.map((row) =>
    row.map((cell, colIdx) => {
      if (cell === null || cell === undefined || String(cell).trim() === "") return cell;
      if (dateSet.has(colIdx)) {
        const parsed = parseFlexibleDate(cell, dayFirst);
        if (parsed) {
          datesFixed += 1;
          return parsed;
        }
        unparsedCount += 1;
        return cell;
      }
      if (numSet.has(colIdx)) {
        const parsed = parseFlexibleNumber(cell);
        if (parsed !== null) {
          if (typeof cell !== "number") numbersFixed += 1;
          return parsed;
        }
        unparsedCount += 1;
        return cell;
      }
      return cell;
    }),
  );

  return { headers, rows: nextRows, datesFixed, numbersFixed, unparsedCount };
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
      .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());

  const nextRows = rows.map((row) =>
    row.map((cell, colIdx) => {
      if (!targetSet.has(colIdx) || typeof cell !== "string") return cell;
      let next = cell;
      if (stripNonPrinting) {
        next = next.replace(/[\u0000-\u001F\u007F\u00A0\u200B-\u200D\uFEFF]/g, " ");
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
    lv.setUint16(12, 0, true);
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
    cv.setUint16(14, 0, true);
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
