import type { ComplianceDateEntry, ComplianceRule } from "@/types/tools";
import { formatDmy } from "./dateInput";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function daysInMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

/** Generate recurring due-date entries that fall inside (year, month1To12). */
export function generateRecurringDatesForMonth(
  rules: ComplianceRule[],
  year: number,
  month1To12: number,
): ComplianceDateEntry[] {
  const out: ComplianceDateEntry[] = [];

  for (const rule of rules) {
    // Which source period month maps to (year, month1To12) after adding rule.monthOffset?
    let periodMonth = month1To12 - rule.monthOffset;
    let periodYear = year;
    while (periodMonth <= 0) {
      periodMonth += 12;
      periodYear -= 1;
    }

    if (rule.frequency === "quarterly") {
      const qMonths = rule.quarterEndMonths ?? [3, 6, 9, 12];
      if (!qMonths.includes(periodMonth)) continue;
    }

    if (rule.frequency === "firstTwoMonths" && periodMonth % 3 === 0) continue;

    // Special statutory rule note: March TDS challan is due 30 April instead of 7 April
    let day = rule.dayOfMonth;
    if (rule.id === "tds-challan" && periodMonth === 3 && month1To12 === 4) {
      day = 30;
    }

    const clampedDay = Math.min(day, daysInMonth(year, month1To12));
    const dueDate = `${year}-${pad2(month1To12)}-${pad2(clampedDay)}`;
    const periodLabel =
      rule.frequency === "quarterly"
        ? `Quarter ending ${MONTH_NAMES[periodMonth - 1]} ${periodYear}`
        : `${MONTH_NAMES[periodMonth - 1]} ${periodYear}`;

    out.push({
      id: `${rule.id}-${year}-${pad2(month1To12)}`,
      title: rule.title,
      form: rule.form,
      category: rule.category,
      appliesTo: rule.appliesTo,
      dueDate,
      period: periodLabel,
      notes: rule.notes,
      source: rule.source,
    });
  }

  return out;
}

export function getComplianceForMonth(
  staticDates: ComplianceDateEntry[],
  rules: ComplianceRule[],
  year: number,
  month1To12: number,
): ComplianceDateEntry[] {
  const prefix = `${year}-${pad2(month1To12)}-`;
  const recurring = generateRecurringDatesForMonth(rules, year, month1To12);
  // An extended deadline shows only in the month it moved to
  const matchingStatic = staticDates.filter((d) => (d.extendedTo || d.dueDate).startsWith(prefix));
  return [...matchingStatic, ...recurring].sort((a, b) =>
    (a.extendedTo || a.dueDate).localeCompare(b.extendedTo || b.dueDate),
  );
}

export function getUpcomingComplianceMonths(
  staticDates: ComplianceDateEntry[],
  rules: ComplianceRule[],
  startYear: number,
  startMonth1To12: number,
  monthCount = 3,
): Array<{ year: number; month: number; label: string; entries: ComplianceDateEntry[] }> {
  const result: Array<{ year: number; month: number; label: string; entries: ComplianceDateEntry[] }> = [];
  let y = startYear;
  let m = startMonth1To12;
  for (let i = 0; i < monthCount; i++) {
    result.push({
      year: y,
      month: m,
      label: `${MONTH_NAMES[m - 1]} ${y}`,
      entries: getComplianceForMonth(staticDates, rules, y, m),
    });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return result;
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function nextIsoDay(dateStr: string): string {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr.replace(/-/g, "");
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1));
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`;
}

/** Calendar apps expect lines of at most 75 bytes; longer ones continue on the next line after a space. */
function foldIcsLine(line: string): string {
  const parts: string[] = [];
  let part = "";
  let bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > 74) {
      parts.push(part);
      part = "";
      bytes = 0;
    }
    part += ch;
    bytes += size;
  }
  parts.push(part);
  return parts.join("\r\n ");
}

const eventTitle = (e: ComplianceDateEntry) => `[${e.category}] ${e.title} (${e.form})`;
const eventDetails = (e: ComplianceDateEntry) =>
  `Period: ${e.period}\nApplies to: ${e.appliesTo}${e.extendedTo ? `\nExtended from ${formatDmy(e.dueDate)}` : ""}\n${e.notes}\nSource: ${e.source}`;

/** Opens Google Calendar with one deadline filled in as an all-day event, ready to save. */
export function googleCalendarUrl(e: ComplianceDateEntry): string {
  const effective = e.extendedTo || e.dueDate;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(e),
    dates: `${effective.replace(/-/g, "")}/${nextIsoDay(effective)}`,
    details: eventDetails(e),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function buildIcsContent(entries: ComplianceDateEntry[], stampDate = new Date()): string {
  const dtStamp = `${stampDate.getUTCFullYear()}${pad2(stampDate.getUTCMonth() + 1)}${pad2(
    stampDate.getUTCDate(),
  )}T${pad2(stampDate.getUTCHours())}${pad2(stampDate.getUTCMinutes())}${pad2(stampDate.getUTCSeconds())}Z`;

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Farukh Khan//Compliance Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const e of entries) {
    const effective = e.extendedTo || e.dueDate;
    const dtStart = effective.replace(/-/g, "");
    const dtEnd = nextIsoDay(effective);
    const summary = escapeIcsText(eventTitle(e));
    const desc = escapeIcsText(eventDetails(e));

    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}-${dtStart}@farukhkhan.com`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      "BEGIN:VALARM",
      // 9 am two days before: an all-day event starts at midnight, so a plain "2 days" would ring at midnight
      "TRIGGER:-P1DT15H",
      "ACTION:DISPLAY",
      `DESCRIPTION:Reminder: ${summary} due in 2 days`,
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}
