import type { AccentHeading, Media } from "./common";

export type ToolIconKey =
  | "gst"
  | "tds"
  | "tax"
  | "calendar"
  | "words"
  | "shield"
  | "clock"
  | "reconcile"
  | "tally"
  | "bank"
  | "excel"
  | "invoice"
  | "depreciation";

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface ToolDoc {
  title: string;
  slug: string;
  shortDescription: string;
  icon: ToolIconKey;
  badge?: string;
  seo: {
    title: string;
    description: string;
  };
  heading: AccentHeading;
  lead: string;
  howItWorks: string[];
  formulaText: string;
  workedExample: string;
  faqs: ToolFaqItem[];
  relatedSlugs: string[];
  ctaText: string;
  ctaLabel: string;
  updatedAt: string;
  status: "live" | "hidden";
  usesTaxConfig?: boolean;
  isFileTool?: boolean;
}

export interface ToolGroup {
  title: string;
  description: string;
  toolSlugs: string[];
}

export interface ToolsHubData {
  seo: {
    title: string;
    description: string;
  };
  heading: AccentHeading;
  intro: string;
  trustChips: string[];
  groups: ToolGroup[];
  faqs: ToolFaqItem[];
  disclaimer: string;
  heroTexture?: Media;
  heroRays?: Media;
}

export interface TaxConfigMeta {
  validFrom: string;
  validTo?: string;
  label: string;
  source: string;
  sourceLabel?: string;
  lastChecked: string;
  verified: boolean;
}

export interface GstRateOption {
  rate: number;
  label: string;
  notes?: string;
  /** No longer charged; offered only for old invoices */
  historical?: boolean;
}

export interface GstStateCode {
  code: string;
  name: string;
}

export interface TaxSlab {
  upto: number | null;
  rate: number;
}

export interface SurchargeBand {
  above: number;
  upto: number | null;
  rate: number;
}

export interface RebateRule {
  limit: number;
  maxAmount: number;
  marginalRelief: boolean;
}

export interface OldAgeBracket {
  id: "below60" | "60to80" | "above80";
  label: string;
  slabs: TaxSlab[];
}

export interface IncomeTaxYearConfig {
  fy: string;
  ay: string;
  label: string;
  validFrom: string;
  source: string;
  verified: boolean;
  cessPercent: number;
  surchargeCapNewRegime?: number;
  surchargeBands: SurchargeBand[];
  hraMetroPercent: number;
  hraNonMetroPercent: number;
  newRegime: {
    standardDeduction: number;
    slabs: TaxSlab[];
    rebate: RebateRule;
    /** 80CCD(2) employer NPS limit, as % of Basic + DA */
    employerNpsPercent: number;
    allowedDeductions: string[];
  };
  oldRegime: {
    standardDeduction: number;
    ageBrackets: OldAgeBracket[];
    rebate: RebateRule;
    /** 80CCD(2) employer NPS limit, as % of Basic + DA (non-government employers) */
    employerNpsPercent: number;
    deductionLimits: {
      sec80C: number;
      sec80D: number;
      sec80CCD1B: number;
      sec24b: number;
    };
  };
}

export interface TdsSectionConfig {
  code: string;
  oldSection: string;
  newSection: string;
  nature: string;
  keywords: string[];
  payeeRates: {
    individualHuf: number;
    company: number;
    noPan: number;
  };
  enforceMinNoPanRate: boolean;
  threshold: {
    amount: number;
    basis: "perPayment" | "annualAggregate";
    /** A second limit: one payment above this is taxed even while the yearly total is within `amount` (194C) */
    singlePayment?: number;
    /** `perPayment` limits that the law sets for a month (rent) */
    perMonth?: true;
    /** Only the part above the limit is taxed (194Q); otherwise the whole amount is */
    onExcessOnly?: true;
    /** Tax starts at exactly the limit, not only above it (194-IA) */
    atOrAbove?: true;
  };
  depositDue: string;
  returnForm: string;
  notes: string;
}

export interface GstLateFeeRule {
  returnType: "GSTR-1" | "GSTR-3B";
  label: string;
  nilPerDay: number;
  nonNilPerDay: number;
  nilMaxCap: number;
  turnoverBands: Array<{
    id: string;
    label: string;
    maxCap: number;
  }>;
}

export interface InterestFeeRulesConfig {
  gstLateFee: GstLateFeeRule[];
  gstInterest: {
    latePaymentRatePa: number;
    wrongItcRatePa: number;
    daysInYear: number;
    dueDateCountsAsLate: boolean;
  };
  tdsRules: {
    lateDeductionRatePerMonth: number;
    lateDepositRatePerMonth: number;
    partMonthCountsAsFull: boolean;
    lateReturnFeePerDay234E: number;
    capAtTdsAmount: boolean;
  };
}

export interface ItDepreciationBlock {
  id: string;
  name: string;
  rate: number;
  halfRateIfPutToUseLessThan180Days: boolean;
  notes?: string;
}

export interface CompaniesActAssetClass {
  id: string;
  name: string;
  usefulLifeYears: number;
}

export interface DepreciationConfig {
  itBlocks: ItDepreciationBlock[];
  companiesActAssets: CompaniesActAssetClass[];
  residualValuePercent: number;
}

export interface TaxConfig {
  meta: TaxConfigMeta;
  gstRates: GstRateOption[];
  gstCessNotes: string;
  gstStates: GstStateCode[];
  incomeTaxYears: IncomeTaxYearConfig[];
  tdsSections: TdsSectionConfig[];
  interestFeeRules: InterestFeeRulesConfig;
  depreciation: DepreciationConfig;
  disclaimer: string;
}

export type ComplianceCategory = "GST" | "TDS" | "Income tax" | "ROC" | "PF/ESI" | "Other";

export interface ComplianceDateEntry {
  id: string;
  title: string;
  form: string;
  category: ComplianceCategory;
  appliesTo: string;
  dueDate: string;
  period: string;
  extendedTo?: string;
  notes: string;
  source: string;
}

export interface ComplianceRule {
  id: string;
  title: string;
  form: string;
  category: ComplianceCategory;
  appliesTo: string;
  dayOfMonth: number;
  /** `firstTwoMonths` = every month except the last one of a quarter */
  frequency: "monthly" | "quarterly" | "firstTwoMonths";
  quarterEndMonths?: number[];
  monthOffset: number;
  notes: string;
  source: string;
}
