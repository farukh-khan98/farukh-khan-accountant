import { formatDmy } from "@/lib/tools/dateInput";
import type { TaxConfigMeta } from "@/types/tools";

export default function TaxConfigNote({ meta }: { meta: TaxConfigMeta }) {
  return (
    <div className="mt-4 flex flex-col gap-2 text-xs leading-5 text-muted">
      {!meta.verified ? (
        <div
          role="note"
          className="rounded-xl border border-[#f59e0b]/40 bg-[#fef3c7]/70 px-3.5 py-2.5 text-[13px] font-medium text-[#92400e]"
        >
          Estimate only. A Chartered Accountant has not reviewed these {meta.label} rates yet. Confirm them before you file or pay.
        </div>
      ) : null}
      <p>
        Based on rates for <strong className="font-semibold text-ink-black">{meta.label}</strong> (valid from{" "}
        {formatDmy(meta.validFrom)}). Last checked: {formatDmy(meta.lastChecked)}.{" "}
        {meta.verified ? "Reviewed by a Chartered Accountant. " : null}
        <a
          href={meta.source}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-sky-text underline hover:text-brand"
        >
          {meta.sourceLabel || "Official source"}
        </a>
      </p>
    </div>
  );
}
