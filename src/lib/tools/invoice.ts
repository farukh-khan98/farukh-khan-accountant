import { fromPaise, percentOfPaise, roundHalfUp, toPaise } from "./money";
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

export function extractStateCodeFromGstinOrState(gstin: string, fallbackStateCode: string): string {
  const clean = gstin.trim().toUpperCase();
  if (/^[0-9]{2}/.test(clean)) return clean.slice(0, 2);
  return fallbackStateCode;
}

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
    const gstPaise = percentOfPaise(taxablePaise, gstPct);

    let cgstPaise = 0;
    let sgstPaise = 0;
    let igstPaise = 0;

    if (isIntraState) {
      const half = Math.floor(gstPaise / 2);
      const extra = gstPaise % 2;
      cgstPaise = half + extra;
      sgstPaise = half;
    } else {
      igstPaise = gstPaise;
    }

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
      lineTotal: fromPaise(taxablePaise + gstPaise),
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
