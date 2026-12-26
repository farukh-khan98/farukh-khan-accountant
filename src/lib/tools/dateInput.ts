import { parseIsoDateUtc } from "./interest";

/** Helpers for the date field and its calendar. Dates are YYYY-MM-DD strings, so time zones never shift a day. */

const pad2 = (n: number) => String(n).padStart(2, "0");
const toIso = (d: Date) => `${String(d.getUTCFullYear()).padStart(4, "0")}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
const parts = (iso: string) => iso.split("-").map(Number) as [number, number, number];

/** "2026-04-01" -> "01/04/2026"; an empty or impossible date gives "". */
export function formatDmy(iso: string): string {
  if (!parseIsoDateUtc(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Reads a typed day, month and year: 1/4/2026, 01-04-2026, 01.04.2026 or 01042026. Undefined when it is not a real date. */
export function parseDmy(text: string): string | undefined {
  const t = text.trim();
  const m = t.match(/^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})$/) ?? t.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (!m) return undefined;
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return parseIsoDateUtc(iso) ? iso : undefined;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = parts(iso);
  return toIso(new Date(Date.UTC(y, m - 1, d + days)));
}

/** The same day in another month, or that month's last day when it is shorter (31 January + 1 -> 28 February). */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = parts(iso);
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return toIso(new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))));
}

export const weekday = (iso: string): number => {
  const [y, m, d] = parts(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

/** Six weeks from Sunday, so the calendar keeps its height from month to month. */
export function monthWeeks(iso: string): string[][] {
  const first = `${iso.slice(0, 7)}-01`;
  const start = addDays(first, -weekday(first));
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
}
