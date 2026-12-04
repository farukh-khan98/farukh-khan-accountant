"use client";

import { useMemo, useState } from "react";
import { SearchIcon } from "@/components/common/Icons";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import { formatINR } from "@/lib/tools/money";
import { searchTdsSections } from "@/lib/tools/tds";
import type { TaxConfig } from "@/types/tools";

/** Search any payment (rent, commission, professional fees...) and see the section, rate, limit and due date. */
export default function TdsRateFinder({ taxConfig }: { taxConfig: TaxConfig }) {
  const [query, setQuery] = useState("");
  const matches = useMemo(
    () => searchTdsSections(taxConfig.tdsSections, query),
    [taxConfig.tdsSections, query],
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <label
          htmlFor="tds-finder-q"
          className="text-[16px] leading-6 font-medium text-ink-black"
        >
          What are you paying for?
        </label>
        <div className="relative mt-2">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
          <input
            id="tds-finder-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: rent, contractor, professional fees, commission, salary"
            className="min-h-[52px] w-full rounded-full border border-[#e6e6e6] bg-white pr-5 pl-12 text-[16px] text-ink-black outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </div>
        <p className="mt-3 text-sm text-muted" aria-live="polite">
          {matches.length} {matches.length === 1 ? "section" : "sections"} found
        </p>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {matches.map((s) => (
          <li
            key={s.code}
            className="flex flex-col gap-4 rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_18px_36px_-20px_rgb(15_23_42/0.1)] sm:p-6"
          >
            <div>
              <p className="text-sm font-semibold text-brand">
                {s.oldSection}{" "}
                <span className="font-normal text-muted">/ {s.newSection}</span>
              </p>
              <h2 className="font-heading mt-1 text-[19px] leading-[26px] font-semibold text-ink-black">
                {s.nature}
              </h2>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-center">
              {[
                ["Individual / HUF", `${s.payeeRates.individualHuf}%`],
                ["Company / Firm", `${s.payeeRates.company}%`],
                ["No PAN", `${s.payeeRates.noPan}%`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-[#f4f7ff] px-2 py-3">
                  <dt className="text-[12px] leading-4 text-muted">{k}</dt>
                  <dd className="font-heading mt-1 text-[20px] leading-6 font-semibold text-brand">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            <dl className="flex flex-col gap-1.5 text-[15px] leading-6 text-ink-black/85">
              <div>
                <dt className="inline font-medium">Limit: </dt>
                <dd className="inline">
                  {formatINR(s.threshold.amount, { decimals: 0 })} (
                  {s.threshold.basis === "annualAggregate"
                    ? "in a year"
                    : "per payment"}
                  )
                </dd>
              </div>
              <div>
                <dt className="inline font-medium">Deposit by: </dt>
                <dd className="inline">{s.depositDue}</dd>
              </div>
              <div>
                <dt className="inline font-medium">Return: </dt>
                <dd className="inline">{s.returnForm}</dd>
              </div>
            </dl>
            {s.notes ? (
              <p className="text-sm leading-5 text-muted">{s.notes}</p>
            ) : null}
          </li>
        ))}
      </ul>
      {matches.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#d6dbe8] p-6 text-center text-muted">
          No match. Try a simpler word such as rent, contractor or commission.
        </p>
      ) : null}
      <TaxConfigNote meta={taxConfig.meta} />
    </div>
  );
}
