/** Starting dates for the calculators, worked out from today's date in India. All dates are YYYY-MM-DD strings. */

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Day `day` of the month `offset` months away from the month of `today`; day 0 is the last day of the month before. */
function monthDay(today: string, offset: number, day: number): string {
  const [y, m] = today.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + offset, day));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export const todayInIndia = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** The year the Indian financial year (April to March) of this date starts in. */
export function fyStartYearOf(date: string): number {
  const [y, m] = date.split("-").map(Number);
  return m >= 4 ? y : y - 1;
}

/** "2026-27" */
export const fyName = (startYear: number): string => `${startYear}-${pad2((startYear + 1) % 100)}`;

/** Example GST dates: last month's 20th, filed on the 5th of this month. */
export const gstExampleDates = (today: string) => ({ due: monthDay(today, -1, 20), actual: monthDay(today, 0, 5) });

/** Example TDS dates: deducted at a recent month end, deposited about a month late, quarterly return 12 days late. */
export function tdsExampleDates(today: string) {
  const deduction = monthDay(today, -2, 0);
  const [y, m] = deduction.split("-").map(Number);
  // Deposit is due on the 7th of the next month, but on 30 April for March deductions.
  const depositDue = m === 3 ? `${y}-04-30` : monthDay(deduction, 1, 7);
  const depositActual = monthDay(depositDue, 1, 10);
  // Quarterly returns: 31 July, 31 October, 31 January and 31 May.
  const returnDue = m <= 3 ? `${y}-05-31` : m <= 6 ? `${y}-07-31` : m <= 9 ? `${y}-10-31` : `${y + 1}-01-31`;
  const [ry, rm] = returnDue.split("-").map(Number);
  return { deduction, depositDue, depositActual, returnDue, returnActual: `${ry}-${pad2(rm + 1)}-12` };
}
