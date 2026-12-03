import type { TaxConfigMeta } from "@/types/tools";

export default function TaxConfigNote({ meta }: { meta: TaxConfigMeta }) {
  return (
    <div className="mt-4 flex flex-col gap-2 text-xs leading-5 text-muted">
      {!meta.verified ? (
        <div
          role="note"
          className="rounded-xl border border-[#f59e0b]/40 bg-[#fef3c7]/70 px-3.5 py-2.5 text-[13px] font-medium text-[#92400e]"
        >
          Rates pending CA verification: figures shown use placeholder configuration for {meta.label}. Verify before filing.
        </div>
      ) : null}
      <p>
        Based on rates for <strong className="font-semibold text-ink-black">{meta.label}</strong> (valid from{" "}
        {meta.validFrom}). Last checked: {meta.lastChecked}.{" "}
        {meta.verified ? "Verified." : "Rates pending verification."}{" "}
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
