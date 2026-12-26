import type { GstRateOption, GstStateCode } from "@/types/tools";
import { formatDmy } from "./dateInput";
import { validateGstin, validatePan } from "./gstin";
import { fromPaise, percentOfPaise, roundHalfUp, toPaise } from "./money";
import type { SheetExport } from "./spreadsheetIo";
import { amountToWords } from "./words";

export interface InvoiceLineInput {
  id: string;
  description: string;
  hsnSac: string;
  quantity: number;
  unit: string;
  rate: number;
  discountPercent: number;
  gstRatePercent: number;
}

export interface InvoiceLineCalculated extends InvoiceLineInput {
  grossAmount: number;
  discountAmount: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  lineTotal: number;
}

export interface InvoiceSummary {
  isIntraState: boolean;
  lines: InvoiceLineCalculated[];
  totalTaxable: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
  otherCharges: number;
  beforeRoundOff: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
}

/** The state a GSTIN belongs to, or undefined while it does not start with a known state code. */
export const gstinState = (gstin: string, states: GstStateCode[]): string | undefined =>
  states.find((s) => s.code === gstin.trim().slice(0, 2))?.code;

/** Union territories without their own assembly charge UTGST in place of SGST. */
export const sgstLabel = (stateCode: string): "SGST" | "UTGST" => (["04", "26", "31", "35", "38"].includes(stateCode) ? "UTGST" : "SGST");

export function calculateInvoice(params: {
  sellerStateCode: string;
  placeOfSupplyCode: string;
  lines: InvoiceLineInput[];
  otherCharges?: number;
  enableRoundOff?: boolean;
}): InvoiceSummary {
  const isIntraState =
    Boolean(params.sellerStateCode) &&
    Boolean(params.placeOfSupplyCode) &&
    params.sellerStateCode === params.placeOfSupplyCode;

  let totalTaxablePaise = 0;
  let totalCgstPaise = 0;
  let totalSgstPaise = 0;
  let totalIgstPaise = 0;

  const lines: InvoiceLineCalculated[] = params.lines.map((line) => {
    const qty = Math.max(0, line.quantity || 0);
    const rate = Math.max(0, line.rate || 0);
    const discPct = Math.max(0, Math.min(100, line.discountPercent || 0));
    const gstPct = Math.max(0, line.gstRatePercent || 0);

    const grossPaise = toPaise(roundHalfUp(qty * rate, 2));
    const discPaise = percentOfPaise(grossPaise, discPct);
    const taxablePaise = Math.max(0, grossPaise - discPaise);

    // CGST and SGST are each worked out at half the rate, so the two are always equal as the GST portal expects.
    const halfPaise = isIntraState ? percentOfPaise(taxablePaise, gstPct / 2) : 0;
    const cgstPaise = halfPaise;
    const sgstPaise = halfPaise;
    const igstPaise = isIntraState ? 0 : percentOfPaise(taxablePaise, gstPct);

    totalTaxablePaise += taxablePaise;
    totalCgstPaise += cgstPaise;
    totalSgstPaise += sgstPaise;
    totalIgstPaise += igstPaise;

    return {
      ...line,
      grossAmount: fromPaise(grossPaise),
      discountAmount: fromPaise(discPaise),
      taxableValue: fromPaise(taxablePaise),
      cgst: fromPaise(cgstPaise),
      sgst: fromPaise(sgstPaise),
      igst: fromPaise(igstPaise),
      lineTotal: fromPaise(taxablePaise + cgstPaise + sgstPaise + igstPaise),
    };
  });

  const otherChargesPaise = toPaise(Math.max(0, params.otherCharges || 0));
  const totalTaxPaise = totalCgstPaise + totalSgstPaise + totalIgstPaise;
  const beforeRoundOffPaise = totalTaxablePaise + totalTaxPaise + otherChargesPaise;

  let grandTotalPaise = beforeRoundOffPaise;
  let roundOffPaise = 0;
  if (params.enableRoundOff) {
    const roundedRupees = Math.round(beforeRoundOffPaise / 100);
    grandTotalPaise = roundedRupees * 100;
    roundOffPaise = grandTotalPaise - beforeRoundOffPaise;
  }

  return {
    isIntraState,
    lines,
    totalTaxable: fromPaise(totalTaxablePaise),
    totalCgst: fromPaise(totalCgstPaise),
    totalSgst: fromPaise(totalSgstPaise),
    totalIgst: fromPaise(totalIgstPaise),
    totalTax: fromPaise(totalTaxPaise),
    otherCharges: fromPaise(otherChargesPaise),
    beforeRoundOff: fromPaise(beforeRoundOffPaise),
    roundOff: fromPaise(roundOffPaise),
    grandTotal: fromPaise(grandTotalPaise),
    amountInWords: amountToWords(BigInt(grandTotalPaise), { caseStyle: "title", includeOnly: true }),
  };
}

export interface InvoiceParty {
  name: string;
  address: string;
  gstin: string;
}

export interface InvoiceDetails {
  seller: InvoiceParty & { pan: string; bankDetails: string; notes: string; terms: string };
  buyer: InvoiceParty;
  number: string;
  /** YYYY-MM-DD */
  date: string;
}

/** An invoice for a seller without a GSTIN is not a tax invoice. */
export const invoiceTitle = (sellerGstin: string) => (sellerGstin.trim() ? "Tax Invoice" : "Invoice");

/** GST Rule 46: up to 16 letters, digits, hyphens and slashes. */
export function invoiceNumberError(number: string): string | undefined {
  const n = number.trim();
  if (!n) return "Enter an invoice number.";
  if (n.length > 16) return `GST allows up to 16 characters. This one has ${n.length}.`;
  if (!/^[A-Za-z0-9/-]+$/.test(n)) return "Use only letters, numbers, - and /.";
  return undefined;
}

export const gstinError = (gstin: string, states: GstStateCode[]): string | undefined => {
  if (!gstin.trim()) return undefined;
  const check = validateGstin(gstin, states);
  if (check.valid) return undefined;
  if (check.expectedChecksum) return "This GSTIN has a typing mistake. Check it again.";
  return check.reason ?? "Check this GSTIN.";
};

export function panError(pan: string, gstin: string): string | undefined {
  if (!pan.trim()) return undefined;
  const check = validatePan(pan);
  if (!check.valid) return check.reason ?? "Check this PAN.";
  return gstin.length === 15 && gstin.slice(2, 12) !== check.normalised ? "This PAN is not the one inside your GSTIN." : undefined;
}

/** What is missing or wrong on the invoice, in plain words. Empty when it is ready to send. */
export function invoiceProblems(d: InvoiceDetails, lines: InvoiceLineInput[], states: GstStateCode[], rates: GstRateOption[]): string[] {
  const problems: string[] = [];
  const add = (bad: unknown, text: string) => {
    if (bad) problems.push(text);
  };
  add(!d.seller.name.trim(), "Your business name is missing.");
  add(!d.seller.address.trim(), "Your business address is missing.");
  add(gstinError(d.seller.gstin, states), "Your GSTIN is not correct.");
  add(panError(d.seller.pan, d.seller.gstin), "Your PAN is not correct.");
  add(!d.seller.gstin.trim() && lines.some((l) => l.gstRatePercent > 0), "GST is added but your GSTIN is empty. Only a business with a GSTIN can charge GST; otherwise set the GST rate to 0%.");
  const numberProblem = invoiceNumberError(d.number);
  add(numberProblem, `Invoice number: ${numberProblem}`);
  add(!formatDmy(d.date), "The invoice date is missing.");
  add(!d.buyer.name.trim(), "The buyer's name is missing.");
  add(!d.buyer.address.trim(), "The buyer's address is missing.");
  add(gstinError(d.buyer.gstin, states), "The buyer's GSTIN is not correct.");
  lines.forEach((l, i) => {
    const at = `Item ${i + 1}: `;
    add(!l.description.trim(), `${at}the name is missing.`);
    add(l.hsnSac.trim() && !/^\d{4}(\d{2}){0,2}$/.test(l.hsnSac.trim()), `${at}an HSN / SAC code has 4, 6 or 8 digits.`);
    add(!(l.quantity > 0), `${at}the quantity is missing.`);
    add(!(l.rate > 0), `${at}the rate is missing.`);
    add(d.date >= "2025-09-22" && rates.find((r) => r.rate === l.gstRatePercent)?.historical, `${at}${l.gstRatePercent}% is an old GST rate for this invoice date.`);
  });
  return problems;
}

/** The whole invoice as one Excel sheet: who, what, tax, totals and bank details. */
export function invoiceSheet(d: InvoiceDetails, summary: InvoiceSummary, placeOfSupply: string, sgst: string): SheetExport {
  const taxHeads = summary.isIntraState ? ["CGST", sgst] : ["IGST"];
  const taxOf = (x: { cgst: number; sgst: number; igst: number }) => (summary.isIntraState ? [x.cgst, x.sgst] : [x.igst]);
  const table = ["No.", "Item / service", "HSN / SAC", "Qty", "Unit", "Rate", "Discount %", "Taxable Value", "GST %", ...taxHeads, "Total"];
  const last = table.length - 1;
  const total = (label: string, value: number) => table.map((_, i) => (i === 1 ? label : i === last ? value : ""));
  const block = (label: string, text: string) =>
    text.trim() ? text.trim().split(/\n+/).map((line, i) => [i === 0 ? label : "", line]) : [];

  const rows: SheetExport["rows"] = [
    ["Invoice No.", d.number],
    ["Date", formatDmy(d.date)],
    ["Place of Supply", placeOfSupply],
    [],
    ...block("Seller", d.seller.name),
    ...block("Address", d.seller.address),
    ...block("GSTIN", d.seller.gstin),
    ...block("PAN", d.seller.pan),
    [],
    ...block("Buyer", d.buyer.name),
    ...block("Address", d.buyer.address),
    ...block("GSTIN", d.buyer.gstin),
    [],
  ];
  const boldRows = [rows.length];
  rows.push(
    table,
    ...summary.lines.map((l, i) => [i + 1, l.description, l.hsnSac, l.quantity, l.unit, l.rate, l.discountPercent, l.taxableValue, l.gstRatePercent, ...taxOf(l), l.lineTotal]),
    ["", "Total", "", "", "", "", "", summary.totalTaxable, "", ...taxOf({ cgst: summary.totalCgst, sgst: summary.totalSgst, igst: summary.totalIgst }), fromPaise(toPaise(summary.totalTaxable) + toPaise(summary.totalTax))],
  );
  if (summary.otherCharges) rows.push(total("Other Charges", summary.otherCharges));
  if (summary.roundOff) rows.push(total("Round Off", summary.roundOff));
  boldRows.push(rows.length);
  rows.push(total("Grand Total", summary.grandTotal), [], ["In Words", summary.amountInWords]);
  rows.push(...block("Bank Details", d.seller.bankDetails), ...block("Terms", d.seller.terms), ...block("Notes", d.seller.notes));

  return {
    name: "Invoice",
    headers: [invoiceTitle(d.seller.gstin), ...table.slice(1).map(() => "")],
    rows,
    boldRows,
    moneyColumns: [5, 7, ...taxHeads.map((_, i) => 9 + i), last],
  };
}
