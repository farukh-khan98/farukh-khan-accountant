import { extractBasePaise, fromPaise, percentOfPaise, toPaise } from "./money";

export type GstMode = "add" | "remove";
export type SupplyType = "intra" | "inter";

export interface GstCalculationInput {
  amountRupees: number;
  ratePercent: number;
  mode: GstMode;
  supplyType: SupplyType;
  cessPercent?: number;
}

export interface GstCalculationResult {
  taxableValue: number;
  gstTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
  totalAmount: number;
  splitRounded: boolean;
}

export function calculateGst(input: GstCalculationInput): GstCalculationResult {
  const amountPaise = toPaise(input.amountRupees);
  const rate = Math.max(0, input.ratePercent);
  const cessRate = Math.max(0, input.cessPercent ?? 0);

  if (amountPaise <= 0) {
    return {
      taxableValue: 0,
      gstTotal: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      cess: 0,
      totalAmount: 0,
      splitRounded: false,
    };
  }

  let basePaise: number;
  let gstPaise: number;
  let cessPaise: number;

  if (input.mode === "add") {
    basePaise = amountPaise;
    gstPaise = percentOfPaise(basePaise, rate);
    cessPaise = percentOfPaise(basePaise, cessRate);
  } else {
    // Inclusive amount includes GST (and cess if applied on base: base = total * 100 / (100 + rate + cess))
    basePaise = extractBasePaise(amountPaise, rate + cessRate);
    if (cessRate > 0) {
      cessPaise = percentOfPaise(basePaise, cessRate);
      gstPaise = amountPaise - basePaise - cessPaise;
    } else {
      cessPaise = 0;
      gstPaise = amountPaise - basePaise;
    }
  }

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  let splitRounded = false;

  if (input.supplyType === "intra") {
    const half = Math.floor(gstPaise / 2);
    const extra = gstPaise % 2;
    cgstPaise = half + extra;
    sgstPaise = half;
    splitRounded = extra > 0;
  } else {
    igstPaise = gstPaise;
  }

  const totalPaise = basePaise + gstPaise + cessPaise;

  return {
    taxableValue: fromPaise(basePaise),
    gstTotal: fromPaise(gstPaise),
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    igst: fromPaise(igstPaise),
    cess: fromPaise(cessPaise),
    totalAmount: fromPaise(totalPaise),
    splitRounded,
  };
}

export function calculateGstLines(lines: GstCalculationInput[]): GstCalculationResult {
  let taxablePaise = 0;
  let gstPaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  let cessPaise = 0;
  let splitRounded = false;

  for (const line of lines) {
    const res = calculateGst(line);
    taxablePaise += toPaise(res.taxableValue);
    gstPaise += toPaise(res.gstTotal);
    cgstPaise += toPaise(res.cgst);
    sgstPaise += toPaise(res.sgst);
    igstPaise += toPaise(res.igst);
    cessPaise += toPaise(res.cess);
    if (res.splitRounded) splitRounded = true;
  }

  return {
    taxableValue: fromPaise(taxablePaise),
    gstTotal: fromPaise(gstPaise),
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    igst: fromPaise(igstPaise),
    cess: fromPaise(cessPaise),
    totalAmount: fromPaise(taxablePaise + gstPaise + cessPaise),
    splitRounded,
  };
}
