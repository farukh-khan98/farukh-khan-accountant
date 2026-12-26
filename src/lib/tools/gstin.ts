import type { GstStateCode } from "@/types/tools";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const PAN_ENTITY_TYPES: Record<string, string> = {
  P: "Individual / Person",
  C: "Company",
  H: "Hindu Undivided Family (HUF)",
  F: "Partnership Firm / LLP",
  A: "Association of Persons (AOP)",
  T: "Trust",
  B: "Body of Individuals (BOI)",
  L: "Local Authority",
  J: "Artificial Juridical Person",
  G: "Government",
};

export interface PanValidationResult {
  normalised: string;
  valid: boolean;
  entityType: string | null;
  holderCode: string | null;
  surnameInitial: string | null;
  reason: string | null;
  hints: string[];
}

export function normaliseIdentifier(raw: string): string {
  return raw.toUpperCase().replace(/[\s-]/g, "");
}

export function validatePan(raw: string): PanValidationResult {
  const normalised = normaliseIdentifier(raw);
  const hints: string[] = [];

  if (!normalised) {
    return { normalised, valid: false, entityType: null, holderCode: null, surnameInitial: null, reason: "Enter a 10-character PAN.", hints };
  }
  if (normalised.length !== 10) {
    return {
      normalised,
      valid: false,
      entityType: null,
      holderCode: null,
      surnameInitial: null,
      reason: `PAN must be exactly 10 characters (got ${normalised.length}).`,
      hints,
    };
  }

  // Confusable checks: positions 0..4 and 9 are letters; positions 5..8 are digits.
  if (/[01]/.test(normalised.slice(0, 5) + normalised[9])) {
    hints.push("Positions 1–5 and 10 must be letters (check for 0 instead of O, or 1 instead of I).");
  }
  if (/[OI]/i.test(normalised.slice(5, 9))) {
    hints.push("Positions 6–9 must be digits (check for letter O instead of 0, or I instead of 1).");
  }

  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalised)) {
    return {
      normalised,
      valid: false,
      entityType: null,
      holderCode: null,
      surnameInitial: null,
      reason: "PAN must follow the format AAAAA9999A (5 letters, 4 digits, 1 letter).",
      hints,
    };
  }

  const holderCode = normalised[3];
  const entityType = PAN_ENTITY_TYPES[holderCode] ?? null;
  const surnameInitial = normalised[4];
  if (!entityType) {
    return {
      normalised,
      valid: false,
      entityType,
      holderCode,
      surnameInitial,
      reason: `The 4th letter "${holderCode}" is not a PAN holder type. It must be one of ${Object.keys(PAN_ENTITY_TYPES).join(", ")}.`,
      hints,
    };
  }

  return {
    normalised,
    valid: true,
    entityType,
    holderCode,
    surnameInitial,
    reason: null,
    hints,
  };
}

/** State codes no longer given out, and where their taxpayers are now. */
const OLD_STATE_CODES: Record<string, string> = {
  "25": "25 was Daman and Diu, which is now 26 (Dadra and Nagar Haveli and Daman and Diu).",
  "28": "28 was undivided Andhra Pradesh. Andhra Pradesh is now 37 and Telangana 36.",
};

/** 14th character: Z on normal registrations, D for GST TDS deductors, C for e-commerce TCS collectors. */
const SPECIAL_REGISTRATIONS: Record<string, string> = {
  C: "The 14th character C means an e-commerce operator's TCS registration.",
  D: "The 14th character D means a GST TDS deductor's registration.",
};

export interface GstinValidationResult {
  normalised: string;
  valid: boolean;
  stateCode: string | null;
  stateName: string | null;
  embeddedPan: string | null;
  entityType: string | null;
  registrationNumber: string | null;
  expectedChecksum: string | null;
  actualChecksum: string | null;
  reason: string | null;
  hints: string[];
}

export function computeGstinCheckChar(first14: string): string | null {
  if (first14.length !== 14) return null;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const val = ALPHABET.indexOf(first14[i]);
    if (val < 0) return null;
    const factor = i % 2 === 0 ? 1 : 2;
    const prod = val * factor;
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  const checkVal = (36 - (sum % 36)) % 36;
  return ALPHABET[checkVal];
}

export function validateGstin(raw: string, states: GstStateCode[]): GstinValidationResult {
  const normalised = normaliseIdentifier(raw);
  const hints: string[] = [];

  if (!normalised) {
    return {
      normalised,
      valid: false,
      stateCode: null,
      stateName: null,
      embeddedPan: null,
      entityType: null,
      registrationNumber: null,
      expectedChecksum: null,
      actualChecksum: null,
      reason: "Enter a 15-character GSTIN.",
      hints,
    };
  }

  if (normalised.length !== 15) {
    return {
      normalised,
      valid: false,
      stateCode: null,
      stateName: null,
      embeddedPan: null,
      entityType: null,
      registrationNumber: null,
      expectedChecksum: null,
      actualChecksum: null,
      reason: `GSTIN must be 15 characters long (got ${normalised.length}).`,
      hints,
    };
  }

  if (/[OI]/.test(normalised.slice(0, 2))) {
    hints.push("First 2 characters (state code) must be digits — check O vs 0 or I vs 1.");
  }
  if (normalised[13] !== "Z") {
    hints.push(SPECIAL_REGISTRATIONS[normalised[13]] ?? "The 14th character of a standard GSTIN is normally 'Z'.");
  }

  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][ZCD][0-9A-Z]$/;
  // A TDS deductor can register with its TAN (4 letters, 5 digits, 1 letter) instead of a PAN
  const isTan = /^[0-9]{2}[A-Z]{4}[0-9]{5}[A-Z][1-9A-Z]D[0-9A-Z]$/.test(normalised);
  if (!gstinRegex.test(normalised) && !isTan) {
    return {
      normalised,
      valid: false,
      stateCode: normalised.slice(0, 2),
      stateName: null,
      embeddedPan: normalised.slice(2, 12),
      entityType: null,
      registrationNumber: normalised[12] ?? null,
      expectedChecksum: null,
      actualChecksum: normalised[14] ?? null,
      reason: "GSTIN does not match the 15-character structure (2-digit state + 10-char PAN + entity code + Z + check char).",
      hints,
    };
  }

  const stateCode = normalised.slice(0, 2);
  const state = states.find((s) => s.code === stateCode);
  if (!state) {
    return {
      normalised,
      valid: false,
      stateCode,
      stateName: null,
      embeddedPan: normalised.slice(2, 12),
      entityType: null,
      registrationNumber: normalised[12],
      expectedChecksum: null,
      actualChecksum: normalised[14],
      reason: OLD_STATE_CODES[stateCode] ?? `State code '${stateCode}' is not in the GST state code table.`,
      hints,
    };
  }

  const embeddedPan = normalised.slice(2, 12);
  const panCheck = validatePan(embeddedPan);
  if (!panCheck.valid && !isTan) {
    return {
      normalised,
      valid: false,
      stateCode,
      stateName: state.name,
      embeddedPan,
      entityType: null,
      registrationNumber: normalised[12],
      expectedChecksum: null,
      actualChecksum: normalised[14],
      reason: panCheck.reason ?? "Embedded PAN is invalid.",
      hints,
    };
  }

  const expectedChecksum = computeGstinCheckChar(normalised.slice(0, 14));
  const actualChecksum = normalised[14];
  const valid = expectedChecksum === actualChecksum;

  return {
    normalised,
    valid,
    stateCode,
    stateName: state.name,
    embeddedPan,
    entityType: isTan ? "TDS deductor (registered with its TAN)" : panCheck.entityType,
    registrationNumber: normalised[12],
    expectedChecksum,
    actualChecksum,
    reason: valid ? null : `Checksum mismatch: expected '${expectedChecksum}', got '${actualChecksum}'.`,
    hints,
  };
}
