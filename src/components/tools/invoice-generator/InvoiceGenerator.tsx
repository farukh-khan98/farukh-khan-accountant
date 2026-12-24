"use client";

import { useEffect, useMemo, useState } from "react";
import { DownloadIcon, PrinterIcon } from "@/components/common/Icons";
import DateField from "@/components/tools/fields/DateField";
import MoneyField from "@/components/tools/fields/MoneyField";
import SelectField from "@/components/tools/fields/SelectField";
import { useToday } from "@/components/tools/fields/useToday";
import SavedInputsBar from "@/components/tools/shell/SavedInputsBar";
import { calculateInvoice, extractStateCodeFromGstinOrState, type InvoiceLineInput } from "@/lib/tools/invoice";
import { formatINR } from "@/lib/tools/money";
import { downloadXlsx } from "@/lib/tools/spreadsheetIo";
import { hasLocalKey, readLocalJson, removeLocalKey, writeLocalJson } from "@/lib/tools/storage";
import { fyName, fyStartYearOf } from "@/lib/tools/today";
import type { TaxConfig } from "@/types/tools";

/** Visible label above a plain input (the fields start pre-filled, so a placeholder alone is never seen). */
function Lbl({ text, className, children }: { text: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className ?? ""}`}>
      <span className="text-sm font-medium text-ink-black">{text}</span>
      {children}
    </label>
  );
}

const RING = "outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";
const FIELD = `h-[55px] w-full rounded-2xl border border-[#e6e6e6] bg-white px-4 text-[16px] text-ink-black ${RING}`;
const AREA = `w-full rounded-2xl border border-[#e6e6e6] bg-white p-3.5 text-[16px] text-ink-black ${RING}`;
const CELL = `h-12 w-full rounded-xl border border-[#e6e6e6] bg-white px-3 text-[15px] text-ink-black ${RING}`;

const STORAGE_KEY = "fk_invoice_template_v1";

interface SellerProfile {
  name: string;
  address: string;
  gstin: string;
  pan: string;
  stateCode: string;
  bankDetails: string;
  notes: string;
  terms: string;
}

const DEFAULT_SELLER: SellerProfile = {
  name: "Your Business Name Pvt Ltd",
  address: "SCO 12, Sector 14, Hisar, Haryana 125001",
  gstin: "06ABCDE1234F1Z5",
  pan: "ABCDE1234F",
  stateCode: "06",
  bankDetails: "HDFC Bank · A/c 50200012345678 · IFSC HDFC0001234",
  notes: "Thank you for your business.",
  terms: "1. Subject to Hisar jurisdiction.\n2. Payment due within 15 days of invoice date.",
};

export default function InvoiceGenerator({ taxConfig }: { taxConfig: TaxConfig }) {
  const [seller, setSeller] = useState<SellerProfile>(DEFAULT_SELLER);
  const [hasSaved, setHasSaved] = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);

  const [buyerName, setBuyerName] = useState("Client Enterprise LLP");
  const [buyerAddress, setBuyerAddress] = useState("Plot 42, Udyog Vihar, Gurugram, Haryana 122016");
  const [buyerGstin, setBuyerGstin] = useState("06AAPFU0939F1ZV");
  const [placeOfSupply, setPlaceOfSupply] = useState("06");

  // null = not edited yet: follows today's date
  const today = useToday();
  const [ownNumber, setInvoiceNumber] = useState<string | null>(null);
  const [ownDate, setInvoiceDate] = useState<string | null>(null);
  const invoiceNumber = ownNumber ?? `INV/${fyName(fyStartYearOf(today))}/001`;
  const invoiceDate = ownDate ?? today;
  const [otherCharges, setOtherCharges] = useState<number | null>(0);
  const [enableRoundOff, setEnableRoundOff] = useState(true);

  const [lines, setLines] = useState<InvoiceLineInput[]>([
    {
      id: "line-1",
      description: "Monthly Accounting & GST Retainer",
      hsnSac: "998221",
      quantity: 1,
      unit: "Month",
      rate: 15000,
      discountPercent: 0,
      gstRatePercent: 18,
    },
  ]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (hasLocalKey(STORAGE_KEY)) {
        setSeller(readLocalJson(STORAGE_KEY, DEFAULT_SELLER));
        setHasSaved(true);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const sellerStateCode = useMemo(
    () => extractStateCodeFromGstinOrState(seller.gstin, seller.stateCode),
    [seller.gstin, seller.stateCode],
  );

  const summary = useMemo(
    () =>
      calculateInvoice({
        sellerStateCode,
        placeOfSupplyCode: placeOfSupply,
        lines,
        otherCharges: otherCharges ?? 0,
        enableRoundOff,
      }),
    [sellerStateCode, placeOfSupply, lines, otherCharges, enableRoundOff],
  );

  const stateOptions = useMemo(
    () => taxConfig.gstStates.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` })),
    [taxConfig.gstStates],
  );

  const stateName = (code: string) => taxConfig.gstStates.find((s) => s.code === code)?.name ?? code;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setLogoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        description: "Service / Item",
        hsnSac: "9983",
        quantity: 1,
        unit: "Nos",
        rate: 1000,
        discountPercent: 0,
        gstRatePercent: 18,
      },
    ]);
  };

  const exportExcel = async () => {
    await downloadXlsx(
      [
        {
          name: "Invoice",
          headers: ["Description", "HSN/SAC", "Qty", "Unit", "Rate", "Disc %", "Taxable", "GST %", "CGST", "SGST", "IGST", "Total"],
          rows: [
            ...summary.lines.map((l) => [
              l.description,
              l.hsnSac,
              l.quantity,
              l.unit,
              l.rate,
              l.discountPercent,
              l.taxableValue,
              l.gstRatePercent,
              l.cgst,
              l.sgst,
              l.igst,
              l.lineTotal,
            ]),
            ["Grand Total", "", "", "", "", "", summary.totalTaxable, "", summary.totalCgst, summary.totalSgst, summary.totalIgst, summary.grandTotal],
          ],
        },
      ],
      `${invoiceNumber.replace(/[^\w-]/g, "_")}.xlsx`,
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="print-hide flex flex-col gap-6">
        <SavedInputsBar
          hasSaved={hasSaved}
          saveLabel="Save seller template locally"
          onSave={() => {
            if (writeLocalJson(STORAGE_KEY, seller)) setHasSaved(true);
          }}
          onClear={() => {
            removeLocalKey(STORAGE_KEY);
            setHasSaved(false);
          }}
        />

        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Seller */}
            <div className="flex flex-col gap-3.5">
              <h2 className="text-h4 text-ink">1. Seller (Your Business)</h2>
              <Lbl text="Business name">
<input
                type="text"
                value={seller.name}
                onChange={(e) => setSeller({ ...seller, name: e.target.value })}
                className={`${FIELD}`}
              />
</Lbl>
              <Lbl text="Business address">
<textarea
                rows={2}
                value={seller.address}
                onChange={(e) => setSeller({ ...seller, address: e.target.value })}
                className={`${AREA}`}
              />
</Lbl>
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl text="GSTIN">
<input
                  type="text"
                  value={seller.gstin}
                  onChange={(e) => setSeller({ ...seller, gstin: e.target.value.toUpperCase() })}
                  className={`${FIELD} font-mono uppercase`}
                />
</Lbl>
                <Lbl text="PAN">
<input
                  type="text"
                  value={seller.pan}
                  onChange={(e) => setSeller({ ...seller, pan: e.target.value.toUpperCase() })}
                  className={`${FIELD} font-mono uppercase`}
                />
</Lbl>
              </div>
              <SelectField
                label="Seller State (fallback if GSTIN blank)"
                value={seller.stateCode}
                onChange={(v) => setSeller({ ...seller, stateCode: v })}
                options={stateOptions}
                searchable
              />
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="cursor-pointer rounded-full border border-[#e6e6e6] px-4 py-2 text-xs font-semibold hover:border-brand">
                  Upload Logo (Local only)
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
                </label>
                {logoDataUrl ? (
                  <button type="button" onClick={() => setLogoDataUrl(null)} className="text-xs text-[#f83434] underline">
                    Remove logo
                  </button>
                ) : null}
              </div>
            </div>

            {/* Buyer & Invoice meta */}
            <div className="flex flex-col gap-3.5">
              <h2 className="text-h4 text-ink">2. Buyer & Invoice Details</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="inv-num" className="text-sm font-medium text-ink-black">
                    Invoice Number
                  </label>
                  <input
                    id="inv-num"
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className={FIELD}
                  />
                </div>
                <DateField label="Invoice Date" value={invoiceDate} onChange={setInvoiceDate} />
              </div>
              <Lbl text="Buyer / client name">
<input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className={`${FIELD}`}
              />
</Lbl>
              <Lbl text="Buyer address">
<textarea
                rows={2}
                value={buyerAddress}
                onChange={(e) => setBuyerAddress(e.target.value)}
                className={`${AREA}`}
              />
</Lbl>
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl text="Buyer GSTIN (optional)">
<input
                  type="text"
                  value={buyerGstin}
                  onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                  className={`${FIELD} font-mono uppercase`}
                />
</Lbl>
                <SelectField label="Place of Supply" value={placeOfSupply} onChange={setPlaceOfSupply} options={stateOptions} searchable />
              </div>
            </div>
          </div>

          {/* Line items */}
          <div className="mt-7 border-t border-[#eceef2] pt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-h4 text-ink">3. Line Items</h2>
              <button
                type="button"
                onClick={addLine}
                className="rounded-full border border-brand px-4 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
              >
                + Add Line Item
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {lines.map((line, i) => (
                <div key={line.id} className="grid gap-2.5 rounded-2xl border border-[#eceef2] bg-[#f8f9fc] p-3.5 sm:grid-cols-12">
                  <Lbl text="Item / service" className="sm:col-span-4">
<input
                    type="text"
                    value={line.description}
                    onChange={(e) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, description: e.target.value } : l)))}
                    className={`${CELL}`}
                  />
</Lbl>
                  <Lbl text="HSN / SAC" className="sm:col-span-2">
<input
                    type="text"
                    value={line.hsnSac}
                    onChange={(e) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, hsnSac: e.target.value } : l)))}
                    className={`${CELL}`}
                  />
</Lbl>
                  <Lbl text="Qty" className="sm:col-span-1">
<input
                    type="number"
                    min={0}
                    step={0.01}
                    value={line.quantity}
                    onChange={(e) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, quantity: Math.max(0, Number(e.target.value) || 0) } : l)))}
                    className={`${CELL}`}
                  />
</Lbl>
                  <Lbl text="Rate (₹)" className="sm:col-span-2">
<input
                    type="number"
                    min={0}
                    step={0.01}
                    value={line.rate}
                    onChange={(e) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, rate: Math.max(0, Number(e.target.value) || 0) } : l)))}
                    className={`${CELL}`}
                  />
</Lbl>
                  <Lbl text="Discount %" className="sm:col-span-1">
<input
                    type="number"
                    min={0}
                    max={100}
                    value={line.discountPercent}
                    onChange={(e) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, discountPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)) } : l)))}
                    className={`${CELL}`}
                  />
</Lbl>
                  <Lbl text="GST rate" className="sm:col-span-1">
<select
                    value={line.gstRatePercent}
                    onChange={(e) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, gstRatePercent: Number(e.target.value) } : l)))}
                    className={`${CELL}`}
                  >
                    {taxConfig.gstRates.filter((g) => !g.historical).map((g) => (
                      <option key={g.rate} value={g.rate}>
                        {g.rate}%
                      </option>
                    ))}
                    <optgroup label="Old rates (before 22 Sep 2025)">
                      {taxConfig.gstRates.filter((g) => g.historical).map((g) => (
                        <option key={g.rate} value={g.rate}>
                          {g.rate}%
                        </option>
                      ))}
                    </optgroup>
                  </select>
</Lbl>
                  <div className="flex items-end justify-end pb-3 sm:col-span-1">
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-xs font-medium text-[#f83434] hover:underline"
                      >
                        Del
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <MoneyField label="Shipping / Other Charges" value={otherCharges} onChange={setOtherCharges} />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="seller-bank" className="text-sm font-medium text-ink-black">
                  Bank Details
                </label>
                <input
                  id="seller-bank"
                  type="text"
                  value={seller.bankDetails}
                  onChange={(e) => setSeller({ ...seller, bankDetails: e.target.value })}
                  className={FIELD}
                />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <input
                  id="round-off"
                  type="checkbox"
                  checked={enableRoundOff}
                  onChange={(e) => setEnableRoundOff(e.target.checked)}
                  className="size-5 accent-brand"
                />
                <label htmlFor="round-off" className="text-sm font-medium text-ink-black">
                  Round off Grand Total to nearest ₹1
                </label>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef2] pt-5">
            <p className="text-xs text-muted">
              Note: Plain GST tax invoice maker only — does not generate IRP e-invoices (IRN / QR code).
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={exportExcel}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e6e6e6] bg-white px-5 text-sm font-medium text-ink-black hover:border-brand"
              >
                <DownloadIcon />
                <span>Download .xlsx</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 text-sm font-medium text-white shadow-[0_10px_25px_rgb(18_86_255/0.3)]"
              >
                <PrinterIcon />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live A4 Invoice Sheet */}
      <div className="invoice-print-sheet mx-auto w-full max-w-[820px] rounded-2xl border border-[#e6e6e6] bg-white p-6 text-[13px] leading-5 text-ink-black shadow-[0_24px_50px_-20px_rgb(15_23_42/0.16)] sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-brand pb-5">
          <div className="flex items-start gap-4">
            {logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoDataUrl} alt="Seller logo" className="h-14 w-auto max-w-[140px] object-contain" />
            ) : null}
            <div>
              <h2 className="font-heading text-xl font-semibold text-ink">{seller.name}</h2>
              <p className="mt-1 max-w-[340px] whitespace-pre-line text-xs text-body">{seller.address}</p>
              <p className="mt-1 text-xs">
                {seller.gstin ? <>GSTIN: <strong>{seller.gstin}</strong> · </> : null}
                {seller.pan ? <>PAN: <strong>{seller.pan}</strong></> : null}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-full bg-[#e7eeff] px-3 py-1 text-xs font-semibold tracking-wider text-brand uppercase">
              Tax Invoice
            </span>
            <p className="mt-2 font-heading text-base font-semibold">{invoiceNumber}</p>
            <p className="text-xs text-muted">Date: {invoiceDate}</p>
            <p className="text-xs text-muted">
              Place of Supply: {placeOfSupply} — {stateName(placeOfSupply)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 rounded-xl bg-[#f8f9fc] p-4 sm:grid-cols-2">
          <div>
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">Bill To</span>
            <p className="mt-1 font-heading text-sm font-semibold text-ink">{buyerName}</p>
            <p className="mt-0.5 whitespace-pre-line text-xs text-body">{buyerAddress}</p>
            {buyerGstin ? <p className="mt-1 text-xs">GSTIN: <strong>{buyerGstin}</strong></p> : null}
          </div>
          <div className="sm:text-right">
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">Tax Regime</span>
            <p className="mt-1 text-xs font-semibold text-ink-black">
              {summary.isIntraState ? "Intra-state Supply (CGST + SGST)" : "Inter-state Supply (IGST)"}
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#d8dde8] bg-[#f8f9fc] font-semibold text-muted uppercase">
                <th className="px-2.5 py-2">#</th>
                <th className="px-2.5 py-2">Description</th>
                <th className="px-2.5 py-2">HSN</th>
                <th className="px-2.5 py-2 text-right">Qty</th>
                <th className="px-2.5 py-2 text-right">Rate</th>
                <th className="px-2.5 py-2 text-right">Taxable</th>
                <th className="px-2.5 py-2 text-right">GST %</th>
                {summary.isIntraState ? (
                  <>
                    <th className="px-2.5 py-2 text-right">CGST</th>
                    <th className="px-2.5 py-2 text-right">SGST</th>
                  </>
                ) : (
                  <th className="px-2.5 py-2 text-right">IGST</th>
                )}
                <th className="px-2.5 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eceef2]">
              {summary.lines.map((l, idx) => (
                <tr key={l.id}>
                  <td className="px-2.5 py-2">{idx + 1}</td>
                  <td className="px-2.5 py-2 font-medium">{l.description}</td>
                  <td className="px-2.5 py-2">{l.hsnSac}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{l.quantity}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{formatINR(l.rate, { symbol: false })}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{formatINR(l.taxableValue, { symbol: false })}</td>
                  <td className="px-2.5 py-2 text-right">{l.gstRatePercent}%</td>
                  {summary.isIntraState ? (
                    <>
                      <td className="px-2.5 py-2 text-right tabular-nums">{formatINR(l.cgst, { symbol: false })}</td>
                      <td className="px-2.5 py-2 text-right tabular-nums">{formatINR(l.sgst, { symbol: false })}</td>
                    </>
                  ) : (
                    <td className="px-2.5 py-2 text-right tabular-nums">{formatINR(l.igst, { symbol: false })}</td>
                  )}
                  <td className="px-2.5 py-2 text-right font-semibold tabular-nums">{formatINR(l.lineTotal, { symbol: false })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid gap-5 border-t border-[#e6e6e6] pt-4 sm:grid-cols-[1.2fr_0.8fr]">
          <div className="flex flex-col gap-3 text-xs">
            <div>
              <span className="font-semibold text-muted uppercase">Amount in Words</span>
              <p className="mt-1 font-medium text-ink-black">{summary.amountInWords}</p>
            </div>
            {seller.bankDetails ? (
              <div>
                <span className="font-semibold text-muted uppercase">Bank Details</span>
                <p className="mt-0.5 text-body">{seller.bankDetails}</p>
              </div>
            ) : null}
            <div>
              <span className="font-semibold text-muted uppercase">Terms & Notes</span>
              <p className="mt-0.5 whitespace-pre-line text-body">{seller.terms}</p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-xs">
            <div className="flex justify-between py-1">
              <span className="text-muted">Taxable Total</span>
              <span className="tabular-nums">{formatINR(summary.totalTaxable)}</span>
            </div>
            {summary.isIntraState ? (
              <>
                <div className="flex justify-between py-1">
                  <span className="text-muted">CGST</span>
                  <span className="tabular-nums">{formatINR(summary.totalCgst)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted">SGST</span>
                  <span className="tabular-nums">{formatINR(summary.totalSgst)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between py-1">
                <span className="text-muted">IGST</span>
                <span className="tabular-nums">{formatINR(summary.totalIgst)}</span>
              </div>
            )}
            {summary.otherCharges > 0 ? (
              <div className="flex justify-between py-1">
                <span className="text-muted">Other Charges</span>
                <span className="tabular-nums">{formatINR(summary.otherCharges)}</span>
              </div>
            ) : null}
            {summary.roundOff !== 0 ? (
              <div className="flex justify-between py-1">
                <span className="text-muted">Round Off</span>
                <span className="tabular-nums">{formatINR(summary.roundOff)}</span>
              </div>
            ) : null}
            <div className="mt-1 flex justify-between border-t-2 border-brand pt-2 font-heading text-base font-semibold text-brand">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINR(summary.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
