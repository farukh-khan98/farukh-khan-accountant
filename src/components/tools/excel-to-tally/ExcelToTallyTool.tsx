"use client";

import { useMemo, useState } from "react";
import { DownloadIcon } from "@/components/common/Icons";
import FileDropzone from "@/components/tools/fields/FileDropzone";
import SelectField from "@/components/tools/fields/SelectField";
import type { CellScalar } from "@/lib/tools/excel";
import { downloadXlsx, readSpreadsheetFile, triggerBlobDownload } from "@/lib/tools/spreadsheetIo";
import {
  buildTallyXml,
  parseTallyVouchers,
  type TallyColumnMapping,
  type TallyVoucherType,
} from "@/lib/tools/tally";

const VOUCHER_TYPES: TallyVoucherType[] = ["Purchase", "Sales", "Payment", "Receipt", "Journal", "Contra"];

function autoDetectTallyMapping(headers: string[]): TallyColumnMapping {
  const norm = headers.map((h) => h.toLowerCase().trim());
  const findCol = (re: RegExp) => {
    const i = norm.findIndex((h) => re.test(h));
    return i >= 0 ? i : null;
  };
  const debitCol = findCol(/\b(debit|dr)\b/);
  const creditCol = findCol(/\b(credit|cr)\b/);
  return {
    dateCol: findCol(/date/) ?? 0,
    voucherTypeCol: findCol(/voucher\s*type|vch\s*type|type/),
    voucherNumberCol: findCol(/voucher\s*(no|num|number)|vch\s*no|inv/) ?? Math.min(1, headers.length - 1),
    ledgerCol: findCol(/ledger|particular|party|account/) ?? Math.min(2, headers.length - 1),
    debitCol,
    creditCol,
    amountCol: debitCol === null && creditCol === null ? findCol(/amount|amt/) : null,
    narrationCol: findCol(/narration|remark|note|desc/),
  };
}

export default function ExcelToTallyTool() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CellScalar[][]>([]);
  const [mapping, setMapping] = useState<TallyColumnMapping>({
    dateCol: 0,
    voucherTypeCol: null,
    voucherNumberCol: 1,
    ledgerCol: 2,
    debitCol: 3,
    creditCol: 4,
    amountCol: null,
    narrationCol: 5,
  });

  const [companyName, setCompanyName] = useState("My Test Company");
  const [defaultVchType, setDefaultVchType] = useState<TallyVoucherType>("Purchase");
  const [createMissingLedgers, setCreateMissingLedgers] = useState(false);
  const [existingLedgersText, setExistingLedgersText] = useState("");
  const [defaultParentGroup, setDefaultParentGroup] = useState("Sundry Creditors");
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const sheets = await readSpreadsheetFile(file);
      const first = sheets[0];
      if (!first || first.rows.length === 0) {
        setError("Uploaded file contains no data rows.");
        return;
      }
      setFileName(file.name);
      setHeaders(first.headers);
      setRows(first.rows);
      setMapping(autoDetectTallyMapping(first.headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read file.");
    }
  };

  const downloadTemplate = async () => {
    await downloadXlsx(
      [
        {
          name: "Vouchers",
          headers: ["Date", "Voucher Type", "Voucher Number", "Ledger Name", "Debit", "Credit", "Narration"],
          rows: [
            ["15-04-2026", "Purchase", "PUR-001", "Purchase @ 18%", 10000, 0, "Office Laptop"],
            ["15-04-2026", "Purchase", "PUR-001", "Input CGST", 900, 0, "Office Laptop"],
            ["15-04-2026", "Purchase", "PUR-001", "Input SGST", 900, 0, "Office Laptop"],
            ["15-04-2026", "Purchase", "PUR-001", "ABC Infotech Pvt Ltd", 0, 11800, "Office Laptop"],
          ],
        },
      ],
      "tally-voucher-template.xlsx",
    );
  };

  const parsed = useMemo(() => {
    if (!rows.length) return null;
    return parseTallyVouchers({ rows, mapping, defaultVoucherType: defaultVchType });
  }, [rows, mapping, defaultVchType]);

  const xmlPreview = useMemo(() => {
    if (!parsed || !parsed.vouchers.length) return "";
    return buildTallyXml({
      companyName,
      vouchers: parsed.vouchers,
      createMissingLedgers,
      existingLedgers: existingLedgersText
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean),
      defaultLedgerParent: defaultParentGroup,
    });
  }, [parsed, companyName, createMissingLedgers, existingLedgersText, defaultParentGroup]);

  const downloadXml = () => {
    if (!xmlPreview) return;
    const blob = new Blob([xmlPreview], { type: "application/xml;charset=utf-8" });
    triggerBlobDownload(blob, "tally-vouchers-import.xml");
  };

  return (
    <div className="flex flex-col gap-6">
      <div role="note" className="rounded-2xl border border-[#f59e0b]/40 bg-[#fef3c7]/70 px-5 py-3.5 text-sm text-[#92400e]">
        <strong>Beta Notice:</strong> Tally Prime &amp; Tally.ERP 9 XML schemas vary slightly across versions and GST ledger setups. Always import this XML into a <strong>backup or test company</strong> first.
      </div>

      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h4 text-ink">1. Template & Upload</h2>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-brand px-4 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
          >
            <DownloadIcon />
            <span>Download Sample Template (.xlsx)</span>
          </button>
        </div>

        <FileDropzone
          label="Upload filled voucher Excel or CSV"
          accept=".xlsx,.csv"
          onFiles={handleFile}
          selectedNames={fileName ? [`${fileName} (${rows.length} rows)`] : []}
        />

        {error ? (
          <p role="alert" className="mt-3 text-sm text-[#f83434]">
            {error}
          </p>
        ) : null}

        {headers.length > 0 ? (
          <div className="mt-6 flex flex-col gap-5 border-t border-[#eceef2] pt-5">
            <h3 className="text-h4 text-ink">2. Map Columns & Tally Settings</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["dateCol", "Date *", true],
                  ["voucherNumberCol", "Voucher No *", true],
                  ["ledgerCol", "Ledger Name *", true],
                  ["voucherTypeCol", "Voucher Type", false],
                  ["debitCol", "Debit Amount", false],
                  ["creditCol", "Credit Amount", false],
                  ["amountCol", "Signed Amount (if 1 col)", false],
                  ["narrationCol", "Narration", false],
                ] as const
              ).map(([key, label, req]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted">{label}</label>
                  <select
                    value={mapping[key] === null ? "" : String(mapping[key])}
                    onChange={(e) => {
                      const val = e.target.value === "" ? null : Number(e.target.value);
                      setMapping((prev) => ({ ...prev, [key]: req ? (val ?? 0) : val }));
                    }}
                    className="h-10 rounded-xl border border-[#e6e6e6] bg-white px-2.5 text-xs"
                  >
                    {!req ? <option value="">(None)</option> : null}
                    {headers.map((h, i) => (
                      <option key={`${h}-${i}`} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tally-company" className="text-sm font-medium text-ink-black">
                  Target Tally Company Name
                </label>
                <input
                  id="tally-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="h-12 rounded-2xl border border-[#e6e6e6] px-4 text-sm outline-none focus:border-brand"
                />
              </div>
              <SelectField
                label="Default Voucher Type (when column not mapped)"
                value={defaultVchType}
                onChange={(v) => setDefaultVchType(v as TallyVoucherType)}
                options={VOUCHER_TYPES.map((v) => ({ value: v, label: v }))}
              />
            </div>

            <div className="rounded-2xl bg-[#f8f9fc] p-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-black">
                <input
                  type="checkbox"
                  checked={createMissingLedgers}
                  onChange={(e) => setCreateMissingLedgers(e.target.checked)}
                  className="size-4 accent-brand"
                />
                <span>Include Ledger Master creation XML for missing ledgers</span>
              </label>
              {createMissingLedgers ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted">Default Parent Group for new ledgers</label>
                    <input
                      type="text"
                      value={defaultParentGroup}
                      onChange={(e) => setDefaultParentGroup(e.target.value)}
                      className="h-10 rounded-xl border border-[#e6e6e6] bg-white px-3 text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted">Existing Tally Ledgers to skip (comma or line separated)</label>
                    <textarea
                      rows={2}
                      value={existingLedgersText}
                      onChange={(e) => setExistingLedgersText(e.target.value)}
                      placeholder="Cash, HDFC Bank, Input CGST"
                      className="rounded-xl border border-[#e6e6e6] bg-white p-2 text-xs"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {parsed ? (
        <div className="flex flex-col gap-5 rounded-3xl border border-[#e6e6e6] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-h4 text-ink">3. Validation & XML Export</h3>
              <p className="text-sm text-muted">
                {parsed.vouchers.length} voucher(s) grouped · {parsed.uniqueLedgers.length} unique ledger(s) · {parsed.issues.length} issue(s)
              </p>
            </div>
            <button
              type="button"
              disabled={!xmlPreview}
              onClick={downloadXml}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white disabled:opacity-40"
            >
              <DownloadIcon />
              <span>Download Tally XML (.xml)</span>
            </button>
          </div>

          {parsed.issues.length > 0 ? (
            <div role="alert" className="rounded-2xl border border-[#f83434]/40 bg-[#fee2e2]/50 p-4 text-sm text-[#b91c1c]">
              <strong>Validation Issues ({parsed.issues.length}):</strong>
              <ul className="mt-2 list-disc pl-5 text-xs">
                {parsed.issues.slice(0, 20).map((iss, idx) => (
                  <li key={`${iss.voucherNumber}-${idx}`}>
                    Voucher {iss.voucherNumber}: {iss.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#e6f7ef] px-4 py-3 text-sm font-medium text-[#00703d]">
              All vouchers are balanced and ready for Tally test import.
            </div>
          )}

          {xmlPreview ? (
            <details className="rounded-2xl bg-[#f8f9fc] p-4">
              <summary className="cursor-pointer text-sm font-medium text-ink-black">Preview XML output</summary>
              <pre className="mt-3 max-h-[320px] overflow-auto rounded-xl bg-[#111] p-4 text-xs text-white">
                {xmlPreview.slice(0, 8000)}
                {xmlPreview.length > 8000 ? "\n... (truncated in preview)" : ""}
              </pre>
            </details>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
