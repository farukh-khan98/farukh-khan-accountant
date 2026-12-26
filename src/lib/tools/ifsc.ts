import { normaliseIdentifier } from "./gstin";

const BANK_CODES: Record<string, string> = {
  SBIN: "State Bank of India",
  HDFC: "HDFC Bank",
  ICIC: "ICICI Bank",
  KKBK: "Kotak Mahindra Bank",
  UTIB: "Axis Bank",
  PUNB: "Punjab National Bank",
  BARB: "Bank of Baroda",
  CNRB: "Canara Bank",
  UBIN: "Union Bank of India",
  BKID: "Bank of India",
  IDIB: "Indian Bank",
  IOBA: "Indian Overseas Bank",
  CBIN: "Central Bank of India",
  UCBA: "UCO Bank",
  MAHB: "Bank of Maharashtra",
  PSIB: "Punjab & Sind Bank",
  INDB: "IndusInd Bank",
  YESB: "Yes Bank",
  IDFB: "IDFC FIRST Bank",
  FDRL: "Federal Bank",
  KARB: "Karnataka Bank",
  KVBL: "Karur Vysya Bank",
  RATN: "RBL Bank",
  SIBL: "South Indian Bank",
  TMBL: "Tamilnad Mercantile Bank",
  CSBK: "CSB Bank",
  DCBL: "DCB Bank",
  CIUB: "City Union Bank",
  CITI: "Citibank India",
  HSBC: "HSBC Bank",
  SCBL: "Standard Chartered Bank",
  DBSS: "DBS Bank India",
  AUBL: "AU Small Finance Bank",
  ESFB: "Equitas Small Finance Bank",
  UJVN: "Ujjivan Small Finance Bank",
  PYTM: "Paytm Payments Bank",
  AIRP: "Airtel Payments Bank",
  JIOP: "Jio Payments Bank",
  IPOS: "India Post Payments Bank",
  FINO: "Fino Payments Bank",
  NSPB: "NSDL Payments Bank",
  IBKL: "IDBI Bank",
  BDBL: "Bandhan Bank",
  JAKA: "Jammu and Kashmir Bank",
  DLXB: "Dhanlaxmi Bank",
  NTBL: "Nainital Bank",
  DEUT: "Deutsche Bank",
  BARC: "Barclays Bank",
  BOFA: "Bank of America",
  CHAS: "JP Morgan Chase Bank",
  BNPA: "BNP Paribas Bank",
  JSFB: "Jana Small Finance Bank",
  USFB: "Ujjivan Small Finance Bank",
  SURY: "Suryoday Small Finance Bank",
  ESMF: "ESAF Small Finance Bank",
  CLBL: "Capital Small Finance Bank",
  NESF: "Slice (North East Small Finance Bank)",
  SMCB: "Shivalik Small Finance Bank",
  SRCB: "Saraswat Co-operative Bank",
  COSB: "Cosmos Co-operative Bank",
  SVCB: "SVC Co-operative Bank",
  ABHY: "Abhyudaya Co-operative Bank",
  NKGS: "NKGSB Co-operative Bank",
  TJSB: "TJSB Sahakari Bank",
  RBIS: "Reserve Bank of India",
};

/** Banks that merged into another one; their old IFSC codes were withdrawn. */
const MERGED_BANKS: Record<string, [oldName: string, newName: string]> = {
  SYNB: ["Syndicate Bank", "Canara Bank"],
  CORP: ["Corporation Bank", "Union Bank of India"],
  ANDB: ["Andhra Bank", "Union Bank of India"],
  ORBC: ["Oriental Bank of Commerce", "Punjab National Bank"],
  UTBI: ["United Bank of India", "Punjab National Bank"],
  ALLA: ["Allahabad Bank", "Indian Bank"],
  VIJB: ["Vijaya Bank", "Bank of Baroda"],
  BKDN: ["Dena Bank", "Bank of Baroda"],
  LAVB: ["Lakshmi Vilas Bank", "DBS Bank India"],
};

export interface IfscValidationResult {
  normalised: string;
  valid: boolean;
  bankCode: string | null;
  bankName: string | null;
  branchCode: string | null;
  reason: string | null;
  hints: string[];
}

export function validateIfsc(raw: string): IfscValidationResult {
  const normalised = normaliseIdentifier(raw);
  const hints: string[] = [];

  if (!normalised) {
    return { normalised, valid: false, bankCode: null, bankName: null, branchCode: null, reason: "Enter an 11-character IFSC code.", hints };
  }
  if (normalised.length !== 11) {
    return {
      normalised,
      valid: false,
      bankCode: null,
      bankName: null,
      branchCode: null,
      reason: `IFSC code must be 11 characters (got ${normalised.length}).`,
      hints,
    };
  }

  if (normalised[4] && normalised[4] !== "0") {
    hints.push("The 5th character of an IFSC code is always the digit '0' (zero), not the letter 'O'.");
  }

  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(normalised)) {
    return {
      normalised,
      valid: false,
      bankCode: normalised.slice(0, 4),
      bankName: null,
      branchCode: normalised.slice(5),
      reason: "IFSC must match AAAA0BBBBBB (4 letters + zero + 6 alphanumeric branch characters).",
      hints,
    };
  }

  const bankCode = normalised.slice(0, 4);
  const merged = MERGED_BANKS[bankCode];
  if (merged) hints.push(`${merged[0]} is now part of ${merged[1]}, and its old IFSC codes no longer work. Ask for the new IFSC code.`);
  const bankName = merged ? `${merged[0]} (now ${merged[1]})` : (BANK_CODES[bankCode] ?? "Not in our bank list; check the name with the bank");

  return {
    normalised,
    valid: true,
    bankCode,
    bankName,
    branchCode: normalised.slice(5),
    reason: null,
    hints,
  };
}
