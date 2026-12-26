"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { PrinterIcon } from "@/components/common/Icons";
import DateField from "@/components/tools/fields/DateField";
import MoneyField from "@/components/tools/fields/MoneyField";
import SelectField from "@/components/tools/fields/SelectField";
import { useToday } from "@/components/tools/fields/useToday";
import { DownloadButton } from "@/components/tools/result/DownloadExcelButton";
import SavedInputsBar from "@/components/tools/shell/SavedInputsBar";
import { formatDmy } from "@/lib/tools/dateInput";
import { normaliseIdentifier, validateGstin } from "@/lib/tools/gstin";
import {
  calculateInvoice,
  gstinError,
  gstinState,
  invoiceNumberError,
  invoiceProblems,
  invoiceSheet,
  invoiceTitle,
  panError,
  sgstLabel,
  type InvoiceLineInput,
} from "@/lib/tools/invoice";
import { dateError } from "@/lib/tools/limits";
import { formatINR } from "@/lib/tools/money";
import { downloadXlsx } from "@/lib/tools/spreadsheetIo";
import { hasLocalKey, readLocalJson, removeLocalKey, writeLocalJson } from "@/lib/tools/storage";
import { fyName, fyStartYearOf } from "@/lib/tools/today";
import type { TaxConfig } from "@/types/tools";

/** Visible label above a plain input (the fields start pre-filled, so a placeholder alone is never seen). */
function Lbl({ text, small, error, className, children }: { text: string; small?: boolean; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col ${small ? "gap-1.5" : "gap-2"} ${className ?? ""}`}>
      <span className={`font-medium text-ink-black ${small ? "text-sm" : "text-[16px] leading-6"}`}>{text}</span>
      {children}
      {error ? <span className="text-sm text-[#b91c1c]">{error}</span> : null}
    </label>
  );
}

const RING = "outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";
const FIELD = `h-[55px] w-full rounded-2xl border border-[#e6e6e6] bg-white px-4 text-[16px] text-ink-black ${RING}`;
const AREA = `w-full rounded-2xl border border-[#e6e6e6] bg-white p-3.5 text-[16px] text-ink-black ${RING}`;
const CELL = `h-12 w-full rounded-xl border border-[#e6e6e6] bg-white px-3 text-[15px] text-ink-black ${RING}`;

/** A number that can be cleared and typed freely; anything that is not a number up to `max` is ignored. */
function NumberCell({ value, onChange, max, decimals = 2 }: { value: number; onChange: (value: number) => void; max: number; decimals?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode="decimal"
      placeholder="0"
      value={draft ?? (value ? String(value) : "")}
      onChange={(e) => {
        const text = e.target.value.replace(/[₹,\s]/g, "");
        if (!new RegExp(`^\\d*(\\.\\d{0,${decimals}})?$`).test(text) || Number(text) > max) return;
        setDraft(text);
        onChange(Number(text) || 0);
      }}
      onBlur={() => setDraft(null)}
      className={CELL}
    />
  );
}

const STORAGE_KEY = "fk_invoice_template_v1";
const UNITS = ["Nos", "Pcs", "Kg", "Gm", "Ltr", "Mtr", "Sq Ft", "Box", "Bag", "Set", "Hour", "Day", "Month"];

interface SellerProfile {
  name: string;
  address: string;
  gstin: string;
  pan: string;
  stateCode: string;
  bankDetails: string;
  notes: string;
  terms: string;
  logo: string;
}

const SAMPLE_SELLER: SellerProfile = {
  name: "Your Business Name Pvt Ltd",
  address: "SCO 12, Sector 14, Hisar, Haryana 125001",
  gstin: "06ABCCE1234F1Z6",
  pan: "ABCCE1234F",
  stateCode: "06",
  bankDetails: "HDFC Bank · A/c 50200012345678 · IFSC HDFC0001234",
  notes: "Thank you for your business.",
  terms: "1. Subject to Hisar jurisdiction.\n2. Payment due within 15 days of invoice date.",
  logo: "",
};
const BLANK_SELLER: SellerProfile = { ...SAMPLE_SELLER, name: "", address: "", gstin: "", pan: "", bankDetails: "", notes: "", terms: "" };

const SAMPLE_BUYER = { name: "Client Enterprise LLP", address: "Plot 42, Udyog Vihar, Gurugram, Haryana 122016", gstin: "06ABCFC5678K1Z3" };
const BLANK_BUYER = { name: "", address: "", gstin: "" };

const SAMPLE_LINE: InvoiceLineInput = {
  id: "sample",
  description: "Monthly Accounting & GST Retainer",
  hsnSac: "998221",
  quantity: 1,
  unit: "Month",
  rate: 15000,
  discountPercent: 0,
  gstRatePercent: 18,
};
const blankLine = (): InvoiceLineInput => ({ id: crypto.randomUUID(), description: "", hsnSac: "", quantity: 1, unit: "Nos", rate: 0, discountPercent: 0, gstRatePercent: 18 });

/** Empties the fields that still hold the sample's text and keeps what the user typed. */
function withoutSample<T extends object>(value: T, sample: T, blank: T): T {
  const keys = Object.keys(value) as (keyof T)[];
  return keys.reduce((out, k) => (value[k] === sample[k] ? { ...out, [k]: blank[k] } : out), value);
}

/** Makes the logo small enough to print well and to be saved in the browser. */
async function readLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const width = img.naturalWidth || 400;
    const height = img.naturalHeight || 160;
    const scale = Math.min(1, 480 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function InvoiceGenerator({ taxConfig }: { taxConfig: TaxConfig }) {
  const unitsId = useId();
  const logoInput = useRef<HTMLInputElement>(null);
  const [seller, setSeller] = useState<SellerProfile>(SAMPLE_SELLER);
  const [hasSaved, setHasSaved] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [buyer, setBuyer] = useState(SAMPLE_BUYER);
  const [lines, setLines] = useState<InvoiceLineInput[]>([SAMPLE_LINE]);
  const [otherCharges, setOtherCharges] = useState<number | null>(0);
  const [enableRoundOff, setEnableRoundOff] = useState(true);

  // null = not edited yet: follows today's date, and the buyer's (else the seller's) state
  const today = useToday();
  const [ownNumber, setInvoiceNumber] = useState<string | null>(null);
  const [ownDate, setInvoiceDate] = useState<string | null>(null);
  const [ownPlace, setPlaceOfSupply] = useState<string | null>(null);
  const invoiceNumber = ownNumber ?? `INV/${fyName(fyStartYearOf(today))}/001`;
  const invoiceDate = ownDate ?? today;

  const states = taxConfig.gstStates;
  const gstinSellerState = gstinState(seller.gstin, states);
  const sellerStateCode = gstinSellerState ?? seller.stateCode;
  const buyerState = gstinState(buyer.gstin, states);
  const placeOfSupply = ownPlace ?? buyerState ?? sellerStateCode;
  const sgst = sgstLabel(sellerStateCode);

  const clearSample = () => {
    setSeller((v) => withoutSample(v, SAMPLE_SELLER, BLANK_SELLER));
    setBuyer((v) => withoutSample(v, SAMPLE_BUYER, BLANK_BUYER));
    setLines((prev) => prev.map((l) => (l.description === SAMPLE_LINE.description ? blankLine() : l)));
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!hasLocalKey(STORAGE_KEY)) return;
      // Someone with saved details is here to make a real invoice, so the sample buyer and item go away.
      setSeller({ ...BLANK_SELLER, ...readLocalJson<Partial<SellerProfile>>(STORAGE_KEY, {}) });
      setBuyer(BLANK_BUYER);
      setLines([blankLine()]);
      setHasSaved(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const summary = useMemo(
    () => calculateInvoice({ sellerStateCode, placeOfSupplyCode: placeOfSupply, lines, otherCharges: otherCharges ?? 0, enableRoundOff }),
    [sellerStateCode, placeOfSupply, lines, otherCharges, enableRoundOff],
  );

  const stateOptions = useMemo(() => states.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` })), [states]);
  const stateLabel = (code: string) => stateOptions.find((s) => s.value === code)?.label ?? code;

  const details = { seller, buyer, number: invoiceNumber, date: invoiceDate };
  const problems = invoiceProblems(details, lines, states, taxConfig.gstRates);
  const sampleLeft =
    seller.name === SAMPLE_SELLER.name ||
    seller.gstin === SAMPLE_SELLER.gstin ||
    seller.bankDetails === SAMPLE_SELLER.bankDetails ||
    buyer.name === SAMPLE_BUYER.name ||
    buyer.gstin === SAMPLE_BUYER.gstin;
  const hasDiscount = summary.lines.some((l) => l.discountAmount > 0);
  const fileName = `Invoice-${invoiceNumber.trim().replace(/[^\w-]+/g, "-")}`.replace(/-+$/, "");

  const setSellerGstin = (raw: string) => {
    const gstin = normaliseIdentifier(raw);
    // The PAN is part of the GSTIN, so it fills itself.
    const pan = validateGstin(gstin, states).valid ? gstin.slice(2, 12) : seller.pan;
    setSeller({ ...seller, gstin, pan });
  };

  const setLine = (id: string, patch: Partial<InvoiceLineInput>) => setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be chosen again
    if (!file) return;
    try {
      const logo = await readLogo(file);
      setSeller((v) => ({ ...v, logo }));
      setLogoError(null);
    } catch {
      setLogoError("This picture could not be opened. Choose a PNG or JPG file.");
    }
  };

  // The browser names the PDF after the page title.
  const printInvoice = () => {
    const title = document.title;
    document.title = fileName;
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="print-hide flex flex-col gap-6">
        <SavedInputsBar
          hasSaved={hasSaved}
          saveLabel="Save my business details for next time"
          onSave={() => {
            if (seller.name === SAMPLE_SELLER.name || !seller.name.trim()) return "Fill in your business name first";
            if (!writeLocalJson(STORAGE_KEY, seller)) return "This browser did not allow saving";
            setHasSaved(true);
          }}
          onClear={() => {
            removeLocalKey(STORAGE_KEY);
            setHasSaved(false);
          }}
        />

        {sampleLeft ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-[#e7eeff] px-4 py-3 text-sm text-ink-black">
            <span>This is a sample invoice. Clear it, then fill in your own details.</span>
            <button type="button" onClick={clearSample} className="min-h-[40px] rounded-full bg-brand px-5 text-sm font-medium text-white">
              Clear Sample Details
            </button>
          </div>
        ) : null}

        <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
            {/* Seller */}
            <div className="flex min-w-0 flex-col gap-4">
              <h2 className="text-h4 text-ink">1. Seller (Your Business)</h2>
              <Lbl text="Business name">
                <input type="text" value={seller.name} onChange={(e) => setSeller({ ...seller, name: e.target.value })} className={FIELD} />
              </Lbl>
              <Lbl text="Business address">
                <textarea rows={2} value={seller.address} onChange={(e) => setSeller({ ...seller, address: e.target.value })} className={AREA} />
              </Lbl>
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl text="GSTIN" error={gstinError(seller.gstin, states)}>
                  <input type="text" maxLength={20} value={seller.gstin} onChange={(e) => setSellerGstin(e.target.value)} className={`${FIELD} font-mono uppercase`} />
                </Lbl>
                <Lbl text="PAN" error={panError(seller.pan, seller.gstin)}>
                  <input
                    type="text"
                    maxLength={14}
                    value={seller.pan}
                    onChange={(e) => setSeller({ ...seller, pan: normaliseIdentifier(e.target.value) })}
                    className={`${FIELD} font-mono uppercase`}
                  />
                </Lbl>
              </div>
              {gstinSellerState ? (
                <p className="text-sm text-muted">Your state: {stateLabel(gstinSellerState)} (from your GSTIN)</p>
              ) : (
                <SelectField label="Your State" value={seller.stateCode} onChange={(v) => setSeller({ ...seller, stateCode: v })} options={stateOptions} searchable />
              )}
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <input ref={logoInput} type="file" accept="image/*" onChange={handleLogoUpload} aria-label="Logo picture" className="hidden" />
                <button
                  type="button"
                  onClick={() => logoInput.current?.click()}
                  className="min-h-[40px] rounded-full border border-[#e6e6e6] px-5 text-sm font-medium text-ink-black hover:border-brand"
                >
                  {seller.logo ? "Change Logo" : "Add Your Logo"}
                </button>
                {seller.logo ? (
                  <button type="button" onClick={() => setSeller({ ...seller, logo: "" })} className="text-sm text-[#b91c1c] underline">
                    Remove logo
                  </button>
                ) : null}
                {logoError ? (
                  <span role="alert" className="text-sm text-[#b91c1c]">
                    {logoError}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Buyer & Invoice meta */}
            <div className="flex min-w-0 flex-col gap-4">
              <h2 className="text-h4 text-ink">2. Buyer & Invoice Details</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl text="Invoice Number" error={invoiceNumberError(invoiceNumber)}>
                  <input type="text" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className={FIELD} />
                </Lbl>
                <DateField label="Invoice Date" value={invoiceDate} onChange={setInvoiceDate} error={dateError(invoiceDate)} />
              </div>
              <Lbl text="Buyer / client name">
                <input type="text" value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} className={FIELD} />
              </Lbl>
              <Lbl text="Buyer address">
                <textarea rows={2} value={buyer.address} onChange={(e) => setBuyer({ ...buyer, address: e.target.value })} className={AREA} />
              </Lbl>
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl text="Buyer GSTIN (optional)" error={gstinError(buyer.gstin, states)}>
                  <input
                    type="text"
                    maxLength={20}
                    value={buyer.gstin}
                    onChange={(e) => setBuyer({ ...buyer, gstin: normaliseIdentifier(e.target.value) })}
                    className={`${FIELD} font-mono uppercase`}
                  />
                </Lbl>
                <SelectField label="Place of Supply" value={placeOfSupply} onChange={setPlaceOfSupply} options={stateOptions} searchable />
              </div>
              <p className="text-sm text-muted">
                {summary.isIntraState ? `Same state as you, so CGST + ${sgst} is charged.` : "Different state from yours, so IGST is charged."}
                {buyerState && buyerState !== placeOfSupply ? ` The buyer's GSTIN is from ${stateLabel(buyerState)}; check that the place of supply is right.` : null}
              </p>
            </div>
          </div>

          {/* Line items */}
          <div className="mt-7 border-t border-[#eceef2] pt-6">
            <h2 className="mb-3 text-h4 text-ink">3. Items</h2>
            <datalist id={unitsId}>
              {UNITS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <div className="flex flex-col gap-3">
              {lines.map((line, i) => (
                <div key={line.id} className="grid grid-cols-2 gap-3 rounded-2xl border border-[#eceef2] bg-[#f8f9fc] p-3.5 sm:grid-cols-12">
                  <Lbl small text="Item / service" className="col-span-2 sm:col-span-6">
                    <input type="text" value={line.description} onChange={(e) => setLine(line.id, { description: e.target.value })} className={CELL} />
                  </Lbl>
                  <Lbl small text="HSN / SAC" className="col-span-2 sm:col-span-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={line.hsnSac}
                      onChange={(e) => setLine(line.id, { hsnSac: e.target.value.replace(/\D/g, "") })}
                      className={CELL}
                    />
                  </Lbl>
                  <Lbl small text="Quantity" className="sm:col-span-2">
                    <NumberCell value={line.quantity} max={9999999} decimals={3} onChange={(quantity) => setLine(line.id, { quantity })} />
                  </Lbl>
                  <Lbl small text="Unit" className="sm:col-span-2">
                    <input type="text" list={unitsId} maxLength={12} value={line.unit} onChange={(e) => setLine(line.id, { unit: e.target.value })} className={CELL} />
                  </Lbl>
                  <Lbl small text="Rate without GST (₹)" className="col-span-2 sm:col-span-3">
                    <NumberCell value={line.rate} max={99999999} onChange={(rate) => setLine(line.id, { rate })} />
                  </Lbl>
                  <Lbl small text="Discount %" className="sm:col-span-2">
                    <NumberCell value={line.discountPercent} max={100} onChange={(discountPercent) => setLine(line.id, { discountPercent })} />
                  </Lbl>
                  <Lbl small text="GST rate" className="sm:col-span-2">
                    <select value={line.gstRatePercent} onChange={(e) => setLine(line.id, { gstRatePercent: Number(e.target.value) })} className={CELL}>
                      {taxConfig.gstRates
                        .filter((g) => !g.historical)
                        .map((g) => (
                          <option key={g.rate} value={g.rate}>
                            {g.rate}%
                          </option>
                        ))}
                      <optgroup label="Old rates (before 22 Sep 2025)">
                        {taxConfig.gstRates
                          .filter((g) => g.historical)
                          .map((g) => (
                            <option key={g.rate} value={g.rate}>
                              {g.rate}%
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </Lbl>
                  <div className="col-span-2 flex items-end justify-between gap-3 sm:col-span-5 sm:pb-3">
                    <span className="text-sm text-muted">
                      Total with GST: <strong className="font-semibold text-ink-black tabular-nums">{formatINR(summary.lines[i].lineTotal)}</strong>
                    </span>
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        aria-label={`Remove item ${i + 1}`}
                        onClick={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
                        className="text-sm font-medium text-[#b91c1c] hover:underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setLines((prev) => [...prev, blankLine()])}
              className="mt-3 min-h-[44px] rounded-full border border-brand px-5 text-sm font-medium text-brand hover:bg-[#e7eeff]"
            >
              + Add Another Item
            </button>
          </div>

          <div className="mt-7 border-t border-[#eceef2] pt-6">
            <h2 className="mb-3 text-h4 text-ink">4. Charges, Bank Details & Terms</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField
                label="Other Charges (no GST added)"
                value={otherCharges}
                onChange={setOtherCharges}
                max={99999999}
                hint="Delivery or packing usually needs GST too. Add it as an item above so GST is counted."
              />
              <label className="flex items-center gap-3 text-[16px] font-medium text-ink-black sm:pt-2">
                <input type="checkbox" checked={enableRoundOff} onChange={(e) => setEnableRoundOff(e.target.checked)} />
                Round the grand total to the nearest rupee
              </label>
              <Lbl text="Bank details (optional)">
                <textarea rows={3} value={seller.bankDetails} onChange={(e) => setSeller({ ...seller, bankDetails: e.target.value })} className={AREA} />
              </Lbl>
              <Lbl text="Terms (optional)">
                <textarea rows={3} value={seller.terms} onChange={(e) => setSeller({ ...seller, terms: e.target.value })} className={AREA} />
              </Lbl>
              <Lbl text="Note to the buyer (optional)" className="sm:col-span-2">
                <input type="text" value={seller.notes} onChange={(e) => setSeller({ ...seller, notes: e.target.value })} className={FIELD} />
              </Lbl>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-4 border-t border-[#eceef2] pt-5">
            {problems.length > 0 ? (
              <div className="rounded-2xl border border-[#f3d9a4] bg-[#fff8e8] px-4 py-3 text-sm text-[#7a4b00]">
                <p className="font-semibold">Check these before you send the invoice:</p>
                <ul className="mt-1 list-disc pl-5">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex flex-wrap items-start gap-2.5">
              <button
                type="button"
                onClick={printInvoice}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 text-sm font-medium text-white shadow-[0_10px_25px_rgb(18_86_255/0.3)]"
              >
                <PrinterIcon />
                <span>Print / Save as PDF</span>
              </button>
              <DownloadButton
                outline
                label="Download Invoice as Excel"
                onDownload={() => downloadXlsx([invoiceSheet(details, summary, stateLabel(placeOfSupply), sgst)], `${fileName}.xlsx`)}
              />
            </div>
            <p className="text-xs text-muted">This makes a normal GST invoice. It does not make a government e-invoice (IRN / QR code).</p>
          </div>
        </div>
      </div>

      {/* Live A4 Invoice Sheet */}
      <div className="print-area mx-auto w-full max-w-[820px] rounded-2xl border border-[#e6e6e6] bg-white p-6 text-[13px] leading-5 text-ink-black shadow-[0_24px_50px_-20px_rgb(15_23_42/0.16)] sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-brand pb-5">
          <div className="flex items-start gap-4">
            {seller.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={seller.logo} alt="Seller logo" className="h-14 w-auto max-w-[140px] object-contain" />
            ) : null}
            <div>
              <h2 className="font-heading text-xl font-semibold break-words text-ink">{seller.name}</h2>
              <p className="mt-1 max-w-[340px] whitespace-pre-line text-xs text-body">{seller.address}</p>
              <p className="mt-1 text-xs">
                {seller.gstin ? <>GSTIN: <strong>{seller.gstin}</strong></> : null}
                {seller.gstin && seller.pan ? " · " : null}
                {seller.pan ? <>PAN: <strong>{seller.pan}</strong></> : null}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-full bg-[#e7eeff] px-3 py-1 text-xs font-semibold tracking-wider text-brand uppercase">
              {invoiceTitle(seller.gstin)}
            </span>
            <p className="mt-2 font-heading text-base font-semibold">{invoiceNumber}</p>
            <p className="text-xs text-muted">Date: {formatDmy(invoiceDate)}</p>
            <p className="text-xs text-muted">
              Place of Supply: {stateLabel(placeOfSupply)}
            </p>
            <p className="text-xs text-muted">Reverse Charge: No</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 rounded-xl bg-[#f8f9fc] p-4 sm:grid-cols-2">
          <div>
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">Bill To</span>
            <p className="mt-1 font-heading text-sm font-semibold text-ink">{buyer.name}</p>
            <p className="mt-0.5 whitespace-pre-line text-xs text-body">{buyer.address}</p>
            {buyer.gstin ? <p className="mt-1 text-xs">GSTIN: <strong>{buyer.gstin}</strong></p> : null}
          </div>
          <div className="sm:text-right">
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">Type of Supply</span>
            <p className="mt-1 text-xs font-semibold text-ink-black">
              {summary.isIntraState ? `Within the state (CGST + ${sgst})` : "To another state (IGST)"}
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#d8dde8] bg-[#f8f9fc] font-semibold text-muted uppercase">
                <th className="px-2.5 py-2">#</th>
                <th className="px-2.5 py-2">Description</th>
                <th className="px-2.5 py-2">HSN/SAC</th>
                <th className="px-2.5 py-2 text-right">Qty</th>
                <th className="px-2.5 py-2 text-right">Rate</th>
                {hasDiscount ? <th className="px-2.5 py-2 text-right">Disc.</th> : null}
                <th className="px-2.5 py-2 text-right">Taxable</th>
                <th className="px-2.5 py-2 text-right whitespace-nowrap">GST %</th>
                {summary.isIntraState ? (
                  <>
                    <th className="px-2.5 py-2 text-right">CGST</th>
                    <th className="px-2.5 py-2 text-right">{sgst}</th>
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
                  <td className="px-2.5 py-2 font-medium break-words">{l.description}</td>
                  <td className="px-2.5 py-2">{l.hsnSac}</td>
                  <td className="px-2.5 py-2 text-right whitespace-nowrap tabular-nums">
                    {l.quantity} {l.unit}
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{formatINR(l.rate, { symbol: false })}</td>
                  {hasDiscount ? <td className="px-2.5 py-2 text-right tabular-nums">{l.discountPercent}%</td> : null}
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
                <p className="mt-0.5 whitespace-pre-line text-body">{seller.bankDetails}</p>
              </div>
            ) : null}
            {seller.terms ? (
              <div>
                <span className="font-semibold text-muted uppercase">Terms</span>
                <p className="mt-0.5 whitespace-pre-line text-body">{seller.terms}</p>
              </div>
            ) : null}
            {seller.notes ? <p className="text-body">{seller.notes}</p> : null}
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
                  <span className="text-muted">{sgst}</span>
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
            <div className="mt-6 text-right break-inside-avoid">
              <p>For {seller.name || "the seller"}</p>
              <p className="mt-12 text-muted">Authorised Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
