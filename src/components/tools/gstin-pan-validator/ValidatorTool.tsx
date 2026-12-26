"use client";

import { useMemo, useState } from "react";
import ResultCard from "@/components/tools/result/ResultCard";
import type { BreakdownRow } from "@/components/tools/result/BreakdownList";
import TaxConfigNote from "@/components/tools/shell/TaxConfigNote";
import { validateGstin, validatePan } from "@/lib/tools/gstin";
import { validateIfsc } from "@/lib/tools/ifsc";
import type { TaxConfig } from "@/types/tools";

type ValidatorTab = "gstin" | "pan" | "ifsc" | "states";

export default function ValidatorTool({ taxConfig }: { taxConfig: TaxConfig }) {
  const [tab, setTab] = useState<ValidatorTab>("gstin");
  const [gstinInput, setGstinInput] = useState("27AAPFU0939F1ZV");
  const [panInput, setPanInput] = useState("AAPFU0939F");
  const [ifscInput, setIfscInput] = useState("SBIN0001234");
  const [stateSearch, setStateSearch] = useState("");

  const gstinRes = useMemo(() => validateGstin(gstinInput, taxConfig.gstStates), [gstinInput, taxConfig.gstStates]);
  const panRes = useMemo(() => validatePan(panInput), [panInput]);
  const ifscRes = useMemo(() => validateIfsc(ifscInput), [ifscInput]);

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return taxConfig.gstStates;
    return taxConfig.gstStates.filter((s) => s.code.includes(q) || s.name.toLowerCase().includes(q));
  }, [stateSearch, taxConfig.gstStates]);

  const activeResult = useMemo(() => {
    if (tab === "gstin") {
      const rows: BreakdownRow[] = [
        { label: "Normalised GSTIN", value: gstinRes.normalised || "—" },
        { label: "State", value: gstinRes.stateName ? `${gstinRes.stateCode} — ${gstinRes.stateName}` : gstinRes.stateCode || "—" },
        { label: "PAN Inside the GSTIN", value: gstinRes.embeddedPan || "—" },
        { label: "Entity Type", value: gstinRes.entityType || "—" },
        { label: "Entity Registration #", value: gstinRes.registrationNumber || "—" },
        {
          label: "Mod-36 Checksum",
          value: gstinRes.actualChecksum
            ? gstinRes.valid
              ? `Valid (${gstinRes.actualChecksum})`
              : `Invalid (expected ${gstinRes.expectedChecksum ?? "?"}, got ${gstinRes.actualChecksum})`
            : "—",
          tone: gstinRes.valid ? "success" : "danger",
        },
      ];
      return {
        title: "GSTIN Checksum & Structure",
        primaryValue: gstinRes.valid ? "Valid Format" : "Invalid GSTIN",
        subtext: gstinRes.reason ?? "Format and mod-36 checksum passed.",
        valid: gstinRes.valid,
        rows,
        hints: gstinRes.hints,
        copy: `GSTIN: ${gstinRes.normalised} | Status: ${gstinRes.valid ? "Valid" : "Invalid"} | State: ${gstinRes.stateName ?? "-"} | PAN: ${gstinRes.embeddedPan ?? "-"}`,
      };
    }

    if (tab === "pan") {
      const rows: BreakdownRow[] = [
        { label: "Normalised PAN", value: panRes.normalised || "—" },
        { label: "4th Letter Holder Code", value: panRes.holderCode || "—" },
        { label: "Entity Category", value: panRes.entityType || "—" },
        { label: "5th Letter (Surname / Entity Initial)", value: panRes.surnameInitial || "—" },
      ];
      return {
        title: "PAN Structure Check",
        primaryValue: panRes.valid ? "Valid PAN Format" : "Invalid PAN",
        subtext: panRes.reason ?? "Matches standard 10-character PAN structure.",
        valid: panRes.valid,
        rows,
        hints: panRes.hints,
        copy: `PAN: ${panRes.normalised} | Status: ${panRes.valid ? "Valid Format" : "Invalid"} | Category: ${panRes.entityType ?? "-"}`,
      };
    }

    const rows: BreakdownRow[] = [
      { label: "Normalised IFSC", value: ifscRes.normalised || "—" },
      { label: "Bank Code", value: ifscRes.bankCode || "—" },
      { label: "Bank Name", value: ifscRes.bankName || "—" },
      { label: "Branch Code", value: ifscRes.branchCode || "—" },
    ];
    return {
      title: "IFSC Code Check",
      primaryValue: ifscRes.valid ? "Valid IFSC Format" : "Invalid IFSC",
      subtext: ifscRes.reason ?? "11-character IFSC format verified.",
      valid: ifscRes.valid,
      rows,
      hints: ifscRes.hints,
      copy: `IFSC: ${ifscRes.normalised} | Bank: ${ifscRes.bankName ?? "-"} | Branch: ${ifscRes.branchCode ?? "-"}`,
    };
  }, [tab, gstinRes, panRes, ifscRes]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Validator tabs">
        {(
          [
            ["gstin", "GSTIN Validator"],
            ["pan", "PAN Format Check"],
            ["ifsc", "IFSC Check"],
            ["states", "GST State Code List"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition ${
              tab === id ? "bg-brand text-white shadow-[0_6px_14px_rgb(18_86_255/0.25)]" : "border border-[#e6e6e6] bg-white text-ink-black hover:border-brand"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "states" ? (
        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-h4 text-ink">Indian GST State & UT Codes</h2>
            <input
              type="search"
              value={stateSearch}
              onChange={(e) => setStateSearch(e.target.value)}
              placeholder="Search code (e.g. 06) or state..."
              aria-label="Filter GST state codes"
              className="h-11 w-full rounded-xl border border-[#e6e6e6] px-3.5 text-sm outline-none focus:border-brand sm:w-72"
            />
          </div>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredStates.map((s) => (
              <div key={s.code} className="flex items-center justify-between rounded-xl border border-[#eceef2] px-4 py-2.5 text-sm">
                <span className="font-medium text-ink-black">{s.name}</span>
                <span className="rounded-lg bg-[#e7eeff] px-2.5 py-0.5 font-heading font-semibold text-brand">{s.code}</span>
              </div>
            ))}
          </div>
          <TaxConfigNote meta={taxConfig.meta} />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-8">
          <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
            {tab === "gstin" ? (
              <div className="flex flex-col gap-3">
                <label htmlFor="gstin-input" className="text-[16px] font-medium text-ink-black">
                  Enter 15-character GSTIN
                </label>
                <input
                  id="gstin-input"
                  type="text"
                  value={gstinInput}
                  onChange={(e) => setGstinInput(e.target.value)}
                  placeholder="27AAPFU0939F1ZV"
                  maxLength={20}
                  className="h-[55px] w-full rounded-2xl border border-[#e6e6e6] px-4 font-mono text-[16px] uppercase tracking-wider text-ink-black outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <p className="text-xs text-muted">Lowercase, spaces, and hyphens are normalised automatically.</p>
              </div>
            ) : null}

            {tab === "pan" ? (
              <div className="flex flex-col gap-3">
                <label htmlFor="pan-input" className="text-[16px] font-medium text-ink-black">
                  Enter 10-character PAN
                </label>
                <input
                  id="pan-input"
                  type="text"
                  value={panInput}
                  onChange={(e) => setPanInput(e.target.value)}
                  placeholder="AAPFU0939F"
                  maxLength={14}
                  className="h-[55px] w-full rounded-2xl border border-[#e6e6e6] px-4 font-mono text-[16px] uppercase tracking-wider text-ink-black outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <p className="text-xs text-muted">Format: 5 letters + 4 digits + 1 letter. 5th letter reflects surname or entity initial.</p>
              </div>
            ) : null}

            {tab === "ifsc" ? (
              <div className="flex flex-col gap-3">
                <label htmlFor="ifsc-input" className="text-[16px] font-medium text-ink-black">
                  Enter 11-character IFSC Code
                </label>
                <input
                  id="ifsc-input"
                  type="text"
                  value={ifscInput}
                  onChange={(e) => setIfscInput(e.target.value)}
                  placeholder="SBIN0001234"
                  maxLength={15}
                  className="h-[55px] w-full rounded-2xl border border-[#e6e6e6] px-4 font-mono text-[16px] uppercase tracking-wider text-ink-black outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <p className="text-xs text-muted">Finds the bank from the first 4 letters and checks that the 5th character is zero.</p>
              </div>
            ) : null}

            {activeResult.hints.length > 0 ? (
              <div role="status" className="mt-4 rounded-2xl border border-[#f59e0b]/40 bg-[#fef3c7]/60 px-4 py-3 text-sm text-[#92400e]">
                {activeResult.hints.map((h) => (
                  <p key={h}>{h}</p>
                ))}
              </div>
            ) : null}

            <div className="mt-5 rounded-2xl bg-[#f8f9fc] px-4 py-3.5 text-sm leading-6 text-body">
              <strong className="font-semibold text-ink-black">Important check: </strong>
              A correct format does not prove that a GSTIN, PAN or IFSC is active or belongs to a specific party. Always confirm GSTIN registration status on the{" "}
              <a
                href="https://services.gst.gov.in/services/searchtp"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-sky-text underline hover:text-brand"
              >
                official GST Portal Search Taxpayer
              </a>
              .
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <ResultCard
              title={activeResult.title}
              primaryValue={activeResult.primaryValue}
              primarySubtext={activeResult.subtext}
              badges={[{ label: activeResult.valid ? "Passed" : "Check Input", tone: activeResult.valid ? "success" : "amber" }]}
              rows={activeResult.rows}
              copyText={activeResult.copy}
              whatsappText={activeResult.copy}
              showPrint={false}
              footer={tab === "gstin" ? <TaxConfigNote meta={taxConfig.meta} /> : undefined}
            />
          </div>
        </div>
      )}
    </div>
  );
}
