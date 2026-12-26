"use client";

import { DownloadIcon } from "@/components/common/Icons";
import { buildIcsContent, googleCalendarUrl } from "@/lib/tools/dates";
import { triggerBlobDownload } from "@/lib/tools/spreadsheetIo";
import type { ComplianceDateEntry } from "@/types/tools";

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * The two ways to save the deadlines on screen. Apple and Outlook open a calendar file directly; Google does not on
 * phones, so there each deadline also gets a link that opens it ready to save.
 */
export default function AddToCalendar({ entries, monthLabel, fileName }: { entries: ComplianceDateEntry[]; monthLabel: string; fileName: string }) {
  const count = `${entries.length} ${entries.length === 1 ? "deadline" : "deadlines"}`;
  const download = () => triggerBlobDownload(new Blob([buildIcsContent(entries)], { type: "text/calendar;charset=utf-8" }), fileName);

  return (
    <div id="add-to-calendar" className="mt-5 grid gap-6 rounded-2xl border border-[#cfe0ff] bg-[#f5f8ff] p-5 md:grid-cols-2">
      <div>
        <h3 className="font-heading text-[17px] font-semibold text-ink">Apple Calendar or Outlook</h3>
        <p className="mt-1 text-sm leading-6 text-body">
          Download the file, open it and choose Add. It has {count} from {monthLabel}, each with a reminder at 9 am two days before.
        </p>
        <button
          type="button"
          onClick={download}
          className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <DownloadIcon />
          <span>Download calendar file</span>
        </button>
      </div>

      <div>
        <h3 className="font-heading text-[17px] font-semibold text-ink">Google Calendar</h3>
        <p className="mt-1 text-sm leading-6 text-body">Sign in to Google first, then choose a deadline. It opens with the details filled in, so just press Save.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {entries.map((e) => (
            <li key={e.id}>
              <a
                href={googleCalendarUrl(e)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Add ${e.title} to Google Calendar`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#cfe0ff] bg-white px-4 text-sm font-medium text-ink-black transition hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span className="font-semibold text-brand">{shortDate(e.extendedTo || e.dueDate)}</span>
                {e.form}
              </a>
            </li>
          ))}
        </ul>
        {entries.length > 1 ? (
          <p className="mt-3 text-sm leading-6 text-body">
            To add all at once on a computer, download the file and{" "}
            <a
              href="https://calendar.google.com/calendar/r/settings/export"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand-sky-text underline hover:text-brand"
            >
              import it in Google Calendar
            </a>
            .
          </p>
        ) : null}
      </div>
    </div>
  );
}
