import type { ToolDoc, ToolsHubData } from "@/types/tools";
export { COMPLIANCE_FY_STARTS, defaultComplianceDates, defaultComplianceRules, defaultTaxConfig } from "./taxConfig";

const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });

export const defaultToolsHub: ToolsHubData = {
  seo: {
    title: "Free Accounting, GST & Tax Tools for India | Farukh Khan",
    description:
      "Free, no-login tools for Indian accountants and businesses: GST, TDS and income tax calculators, GSTR-2B reconciliation, Excel to Tally XML and more.",
  },
  heading: { lead: "Free Tools For", accent: "Accountants & Businesses" },
  intro:
    "Fast, ad-free calculators and spreadsheet utilities built for Indian accounting workflows. Everything runs directly in your browser — nothing you type or upload ever leaves your device.",
  trustChips: ["100% Free", "No Login Required", "Runs In Your Browser", "India GST & Tax Ready"],
  groups: [
    {
      title: "GST & Compliance",
      description: "Calculators, interest checks, validators, and due-date calendars for day-to-day GST work.",
      toolSlugs: [
        "gst-calculator",
        "gst-tds-interest-late-fee-calculator",
        "gstin-pan-validator",
        "compliance-calendar",
      ],
    },
    {
      title: "Income Tax & TDS",
      description: "Regime comparisons, TDS deduction rules, and asset depreciation schedules.",
      toolSlugs: ["tds-calculator", "tds-rate-finder", "income-tax-calculator", "capital-gains-calculator", "depreciation-calculator"],
    },
    {
      title: "Excel, Bank & Tally Automation",
      description: "Browser-only file tools for monthly reconciliations, bank statements, and Tally imports.",
      toolSlugs: [
        "gstr-2b-reconciliation",
        "excel-to-tally",
        "bank-statement-cleaner",
        "excel-toolkit",
      ],
    },
    {
      title: "Loans, Salary & Investments",
      description: "EMI, SIP, FD, HRA and take-home salary calculators for personal finance questions.",
      toolSlugs: ["emi-calculator", "sip-fd-calculator", "hra-salary-calculator"],
    },
    {
      title: "Documents & Everyday Utilities",
      description: "Clean GST tax invoices and Indian numbering conversions ready for cheques and vouchers.",
      toolSlugs: ["invoice-generator", "amount-in-words"],
    },
  ],
  faqs: [
    {
      question: "Are these accounting tools completely free?",
      answer:
        "Yes. Every calculator and file tool on this site is free to use without sign-up, watermarks, or usage limits.",
    },
    {
      question: "Do you store the invoices, bank statements, or GSTR-2B files I upload?",
      answer:
        "No. All calculations, Excel parsing, reconciliations, and Tally XML generation run locally inside your browser. Your files are never uploaded to any server.",
    },
    {
      question: "Which financial year and tax Act do the calculators follow?",
      answer:
        "Each calculator reads its rates, thresholds, and section references from our central tax configuration and displays the applicable financial year and verification status right below the result.",
    },
    {
      question: "Can I save my inputs or mappings for next month?",
      answer:
        "Yes. Where helpful (such as column mappings or invoice seller details), you can opt in to save settings in your browser's localStorage and clear them at any time.",
    },
  ],
  disclaimer:
    "All tools are provided for general guidance and calculation convenience only. Tax rates, thresholds, and statutory due dates should be verified with a qualified Chartered Accountant or official government portals before filing returns.",
  heroTexture: decor("/images/about/hero-texture.jpg", 1440, 833),
  heroRays: decor("/images/home/hero-bg.png", 1125, 566),
};

const YEAR = 2026;

export const defaultTools: ToolDoc[] = [
  {
    title: "GST Calculator",
    slug: "gst-calculator",
    shortDescription: "Add or remove GST with CGST + SGST / IGST split, optional cess, and multi-line invoice totals.",
    icon: "gst",
    badge: "Popular",
    seo: {
      title: `GST Calculator (Free, Updated ${YEAR}) | Farukh Khan`,
      description:
        "Free Indian GST calculator to add or reverse-calculate GST from a tax-inclusive price, with CGST + SGST or IGST split, cess, and multi-item totals.",
    },
    heading: { lead: "GST", accent: "Calculator" },
    lead: "Calculate GST-exclusive or GST-inclusive amounts in seconds with automatic CGST + SGST or IGST splits, optional compensation cess, and multi-line item totals.",
    howItWorks: [
      "Enter the item or invoice amount in rupees (Indian comma grouping applies automatically).",
      "Choose whether to Add GST to a base value or Remove GST from an inclusive price.",
      "Pick a current GST rate (0%, 0.25%, 3%, 5%, 18%, 40%), an old rate (12% or 28%) for invoices before 22 September 2025, or enter a custom rate.",
      "Select Within state (CGST + SGST) or Other state (IGST), plus optional Cess %.",
      "Switch to Multi-line mode whenever you need to total multiple items at different GST rates.",
    ],
    formulaText:
      "Add GST: GST = Base × Rate / 100; Total = Base + GST. Remove GST: Base = Total × 100 / (100 + Rate); GST = Total − Base. All values are computed in integer paise and rounded half-up.",
    workedExample:
      "Suppose an IT service bill is ₹1,000 before GST at 18% within Haryana: GST is ₹180.00 (CGST ₹90.00 + SGST ₹90.00) and the total invoice value is ₹1,180.00. Reversing ₹1,180.00 at 18% gives a taxable base of ₹1,000.00 and GST of ₹180.00.",
    faqs: [
      {
        question: "How do I reverse-calculate GST from a GST-inclusive price?",
        answer:
          "Select 'Remove GST (amount includes GST)', enter the final price, and choose the GST rate. The tool divides by (100 + Rate) × 100 in integer paise so Base + GST matches your inclusive price.",
      },
      {
        question: "When should I choose CGST + SGST vs IGST?",
        answer:
          "Use CGST + SGST for intra-state supplies where the supplier and place of supply are in the same state or union territory. Use IGST for inter-state supplies and imports.",
      },
      {
        question: "What happens if the GST amount has an odd number of paise?",
        answer:
          "When dividing an odd paisa amount equally between CGST and SGST, the extra 1 paisa is allocated to CGST and flagged as 'split rounded' so CGST + SGST still equals the exact total GST.",
      },
      {
        question: "Can I calculate multiple items with different GST slabs?",
        answer:
          "Yes. Toggle Multi-line mode to add multiple line items with individual amounts, GST rates, and cess percentages, and view the combined invoice summary.",
      },
      {
        question: "Does this calculator include Compensation Cess?",
        answer:
          "Yes. You can enter an optional Cess % which is calculated on the taxable base value alongside GST.",
      },
      {
        question: "Are composition scheme taxpayers covered?",
        answer:
          "Composition dealers cannot charge GST on tax invoices and pay a flat turnover tax instead. Use this calculator only for regular GST taxable supplies.",
      },
    ],
    relatedSlugs: ["gstin-pan-validator", "invoice-generator", "gst-tds-interest-late-fee-calculator"],
    ctaText: "Need help reconciling GSTR-1, GSTR-3B, or GST filings for your business?",
    ctaLabel: "Talk To Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "TDS Calculator & Section Finder",
    slug: "tds-calculator",
    shortDescription: "Check applicable TDS section (old & new Act), threshold catch-up rules, rates, and due dates.",
    icon: "tds",
    seo: {
      title: `TDS Calculator & Section Finder (Free, Updated ${YEAR}) | Farukh Khan`,
      description:
        "Free Indian TDS calculator and section finder. Check TDS rates for rent, contractor, professional fees, commission, threshold aggregation, and deposit due dates.",
    },
    heading: { lead: "TDS Calculator &", accent: "Section Finder" },
    lead: "Look up which TDS section applies to a vendor payment, check whether annual or per-payment thresholds are crossed, and compute the exact TDS and net payable.",
    howItWorks: [
      "Choose the nature of payment (such as professional fees, contractor, rent, or commission) or search in the Section Finder tab.",
      "Select the payee category: Individual / HUF, Company / Firm / Other, or No PAN.",
      "Enter the current payment amount and any amount already paid to the same payee during the financial year.",
      "Review whether the limit is crossed, the TDS rate applied, TDS deductible, net amount payable, deposit due date, and return form.",
    ],
    formulaText:
      "For annual aggregate sections, Aggregate = Prior Payments + Current Payment. Once Aggregate exceeds the threshold, TDS applies on the entire aggregate, less any TDS already deducted. For contractors (194C), one payment above ₹30,000 is also taxed on its own, even while the yearly total is within ₹1,00,000. For goods (194Q), only the part above ₹50 lakh is taxed.",
    workedExample:
      "If you already paid ₹35,000 to a consultant this year (below a ₹50,000 annual threshold) and now pay ₹25,000, the aggregate becomes ₹60,000. At 10%, TDS of ₹6,000 applies on the crossing aggregate (or ₹2,500 if TDS was already deducted earlier).",
    faqs: [
      {
        question: "What happens if the vendor has not provided a PAN?",
        answer:
          "Under higher-rate rules for missing PAN, a minimum 20% rate applies (unless the configured section specifies otherwise). Select 'No PAN' to see the applicable rate.",
      },
      {
        question: "How does the annual aggregate threshold catch-up work?",
        answer:
          "When cumulative payments to a vendor cross the annual threshold mid-year, TDS becomes deductible on the entire aggregate paid so far if no TDS was deducted on earlier tranches.",
      },
      {
        question: "Why are both old and new section references shown?",
        answer:
          "The Income-tax Act, 2025 renumbers sections effective 1 April 2026. The TDS return forms changed too: 24Q is now Form 138, 26Q is Form 140 and 27Q is Form 144. Showing both helps you match old papers with new ones.",
      },
      {
        question: "What if my vendor has a Lower Deduction Certificate?",
        answer:
          "Verify the certificate number, validity period, and approved rate on the TRACES portal before applying a reduced rate instead of the standard section rate.",
      },
      {
        question: "Does this cover non-resident payments under Section 195?",
        answer:
          "No. Cross-border payments depend on DTAA treaties, the nature of the payment and the foreign remittance forms, and should be checked one by one.",
      },
      {
        question: "When must deducted TDS be deposited?",
        answer:
          "For non-government deductors, TDS deducted in a month is generally due by the 7th of the following month (and 30th April for March deductions). For property purchase, rent paid by an individual and 194M payments, it is due within 30 days after the month ends.",
      },
    ],
    relatedSlugs: ["gst-tds-interest-late-fee-calculator", "compliance-calendar", "income-tax-calculator"],
    ctaText: "Need monthly TDS deduction checks and quarterly TDS return filing support?",
    ctaLabel: "Ask About TDS Filing",
    updatedAt: "2026-04-01",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "Income Tax Calculator",
    slug: "income-tax-calculator",
    shortDescription: "Compare New vs Old tax regime side-by-side with HRA exemption, deductions, rebate, surcharge & cess.",
    icon: "tax",
    badge: "Popular",
    seo: {
      title: `Income Tax Calculator — New vs Old Regime (Free, ${YEAR}) | Farukh Khan`,
      description:
        "Compare Indian Income Tax under New Regime vs Old Regime side-by-side with slab breakdown, HRA exemption, 80C/80D/NPS deductions, rebate, surcharge, and cess.",
    },
    heading: { lead: "Income Tax", accent: "Calculator" },
    lead: "Compare your tax liability under the New Tax Regime and Old Tax Regime side by side, complete with slab-wise tax, HRA exemption, marginal relief, surcharge, and 4% cess.",
    howItWorks: [
      "Select the Financial Year and age bracket (relevant for Old Regime senior citizen slabs).",
      "Enter gross salary and any other taxable income (such as interest or freelance income).",
      "Optionally fill Old Regime deductions (80C, 80D, 80CCD(1B) NPS, home-loan interest 24(b)) and HRA inputs.",
      "Review both regimes side-by-side along with the 'Better for you' banner showing exact annual savings.",
    ],
    formulaText:
      "Taxable Income = Gross Income − Standard Deduction − Eligible Regime Deductions. Tax = Slab Tax − Rebate (with marginal relief if configured) + Surcharge (with marginal relief) + 4% Health & Education Cess. Taxable income and the final tax are rounded to the nearest ₹10, as in the income tax return.",
    workedExample:
      "On a salaried income of ₹12,50,000 with ₹75,000 standard deduction in the New Regime, taxable income is ₹11,75,000. If within the rebate limit configured for that FY, rebate reduces basic tax to zero before cess.",
    faqs: [
      {
        question: "Which deductions are allowed in the New Tax Regime?",
        answer:
          "For salaried individuals, the New Regime allows the configured standard deduction and employer contribution to NPS under 80CCD(2), while Chapter VI-A deductions like 80C, 80D, and HRA are generally restricted to the Old Regime.",
      },
      {
        question: "How is HRA exemption calculated?",
        answer:
          "HRA exemption is the lowest of: (1) actual HRA received, (2) rent paid minus 10% of basic salary, or (3) 50% of basic salary in Delhi, Mumbai, Kolkata and Chennai (from FY 2026-27 also Bengaluru, Hyderabad, Pune and Ahmedabad) and 40% in other cities.",
      },
      {
        question: "What is marginal relief on tax rebate or surcharge?",
        answer:
          "When income slightly crosses a rebate threshold or surcharge band, marginal relief caps the extra tax so the additional tax does not exceed the income earned above that threshold.",
      },
      {
        question: "Does age bracket affect the New Tax Regime?",
        answer:
          "No. New Regime slabs are uniform across all ages. Age brackets (below 60, 60–80, 80+) affect only Old Regime basic exemption limits.",
      },
      {
        question: "Are capital gains or crypto taxes included here?",
        answer:
          "Special-rate incomes such as STCG/LTCG on shares or VDA gains are taxed separately at special rates and are outside this salary-and-slab comparison.",
      },
      {
        question: "Can I print the regime comparison for my records?",
        answer:
          "Yes. Use the 'Print / Save as PDF' button on the result card for a clean printable summary.",
      },
    ],
    relatedSlugs: ["tds-calculator", "compliance-calendar", "depreciation-calculator"],
    ctaText: "Want help choosing the optimal regime and filing your ITR cleanly?",
    ctaLabel: "Get ITR Assistance",
    updatedAt: "2026-04-01",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "Compliance Due-Date Calendar",
    slug: "compliance-calendar",
    shortDescription: "Monthly & list calendar of GST, TDS, ITR, ROC & PF/ESI due dates you can add to your calendar.",
    icon: "calendar",
    seo: {
      title: `GST, TDS & ITR Compliance Due-Date Calendar (${YEAR}) | Farukh Khan`,
      description:
        "Free Indian tax & statutory compliance calendar for GST, TDS, Income Tax, Advance Tax, ROC, and PF/ESI due dates with filters. Add them to Google, Apple or Outlook Calendar.",
    },
    heading: { lead: "Compliance Due-Date", accent: "Calendar" },
    lead: "Stay ahead of monthly GST, TDS, Advance Tax, ITR, ROC, and PF/ESI deadlines. Filter by category, mark items done locally, or add the dates to Google, Apple, or Outlook Calendar.",
    howItWorks: [
      "Browse Month grid or List view across any month of the year.",
      "Filter deadlines by category (GST, TDS, Income tax, ROC, PF/ESI) or taxpayer type.",
      "Click any compliance item to read its form, period, official extension note, and portal link.",
      "Click 'Mark done' (stored only in your browser) or 'Add to Calendar' to save the dates in your own calendar.",
    ],
    formulaText:
      "Recurring monthly and quarterly filings (such as GSTR-1 on the 11th, GSTR-3B on the 20th, and TDS challans on the 7th) combine with yearly deadlines and official extensions.",
    workedExample:
      "June 2026 shows the TDS challan (7 June), GSTR-1 (11 June), PF/ESI (15 June) and GSTR-3B (20 June), along with the first Advance Tax instalment on 15 June.",
    faqs: [
      {
        question: "Do due dates automatically shift on Sundays or public holidays?",
        answer:
          "No. Dates are shown exactly as published by the relevant department. Unless an official circular extends a deadline, you should plan payments and filings on or before the published date.",
      },
      {
        question: "How does Add to Calendar work?",
        answer:
          "For Apple Calendar and Outlook, download the calendar file and open it: every deadline shown is added as an all-day event with a reminder two days before. For Google Calendar, sign in to Google first, then choose a deadline and press Save; Google uses your own reminder settings.",
      },
      {
        question: "Where is my 'Mark done' status saved?",
        answer:
          "Completion checkboxes are saved only in your browser's localStorage and are never transmitted to any server.",
      },
      {
        question: "What happens when the government extends a due date?",
        answer:
          "Extended dates display a highlighted badge showing both the original due date and the revised extended deadline.",
      },
      {
        question: "Are QRMP quarterly GST dates included?",
        answer:
          "Yes. Quarterly GSTR-1 (13th) and GSTR-3B (22nd or 24th, depending on your state) appear after each quarter, and the optional IFF (13th) and PMT-06 tax payment (25th) appear for the first two months.",
      },
      {
        question: "Can I filter dates for just GST or just TDS?",
        answer:
          "Yes. Use the category filter chips at the top of the calendar to focus on one or more compliance areas.",
      },
    ],
    relatedSlugs: ["gst-tds-interest-late-fee-calculator", "gst-calculator", "tds-calculator"],
    ctaText: "Never want to miss a GST, TDS, or ROC deadline again?",
    ctaLabel: "Outsource Compliance",
    updatedAt: "2026-04-01",
    status: "live",
  },
  {
    title: "Amount in Words",
    slug: "amount-in-words",
    shortDescription: "Convert rupee numbers (up to 15 digits) into Indian Lakh & Crore words for cheques and invoices.",
    icon: "words",
    seo: {
      title: `Amount in Words (Indian Rupees, Lakh & Crore) | Farukh Khan`,
      description:
        "Convert numbers to Indian Rupee words (Thousand, Lakh, Crore) with paise, Title/UPPER/sentence case, and 'Only' suffix for cheques, vouchers, and invoices.",
    },
    heading: { lead: "Amount In", accent: "Words" },
    lead: "Instantly convert any rupee amount up to 15 digits into clean Indian numbering words (Thousand, Lakh, Crore) for bank cheques, vouchers, and tax invoices.",
    howItWorks: [
      "Type or paste any number up to 15 integer digits and 2 decimal places.",
      "Choose your preferred formatting style: Title Case, UPPERCASE, or Sentence case.",
      "Toggle the 'Only' suffix and customise currency labels if needed (Rupees / Paise by default).",
      "Click Copy Result to paste straight into your invoice, cheque, or Tally narration.",
    ],
    formulaText:
      "Indian numbering groups the last three digits as hundreds and the rest in twos (thousands, lakhs, crores) and processes integer paise using exact BigInt arithmetic to prevent floating-point rounding bugs.",
    workedExample:
      "1,23,45,678.90 converts to: 'One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Rupees and Ninety Paise Only'.",
    faqs: [
      {
        question: "Why does Indian numbering use Lakhs and Crores instead of Millions?",
        answer:
          "Indian banks, GST invoices, and legal agreements follow the 2-digit grouping after hundreds: 1,00,000 is One Lakh and 1,00,00,000 is One Crore.",
      },
      {
        question: "How large a number can this converter handle accurately?",
        answer:
          "Because it parses strings into exact BigInt paise instead of JavaScript floats, it handles up to 15 digits (₹99,99,99,99,99,99,999.99) exactly. For 100 crore and more you can choose 'One Hundred Crore' or 'One Arab'.",
      },
      {
        question: "How are paise handled when the rupee part is zero?",
        answer:
          "Amounts like 0.05 output 'Five Paise Only' without an unnecessary 'Zero Rupees and' prefix.",
      },
      {
        question: "Can I use singular Rupee for ₹1?",
        answer:
          "Yes. Exactly ₹1 outputs 'One Rupee Only' and 1 paisa outputs 'One Paisa Only', while larger amounts use 'Rupees' and 'Paise'.",
      },
      {
        question: "What if I enter more than 2 decimal places?",
        answer:
          "Extra decimals are rounded half-up to 2 decimal places (paise) and clearly shown in the Indian-grouped preview.",
      },
      {
        question: "Is this used inside the Invoice Generator too?",
        answer:
          "Yes. Our free GST Invoice Generator uses this exact engine to print the total invoice amount in words.",
      },
    ],
    relatedSlugs: ["invoice-generator", "gst-calculator", "gstin-pan-validator"],
    ctaText: "Need clean invoicing and daily bookkeeping templates for your team?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-04-01",
    status: "live",
  },
  {
    title: "GSTIN, PAN & IFSC Validator",
    slug: "gstin-pan-validator",
    shortDescription: "Verify GSTIN checksum & state code, PAN structure & holder type, and IFSC bank code format.",
    icon: "shield",
    seo: {
      title: `GSTIN, PAN & IFSC Validator (Free Checksum Check) | Farukh Khan`,
      description:
        "Validate Indian GSTIN (15-digit checksum, state code & embedded PAN), PAN format & entity type, and IFSC format & bank name instantly in your browser.",
    },
    heading: { lead: "GSTIN, PAN &", accent: "IFSC Validator" },
    lead: "Check GSTIN structural format and mod-36 checksum, decode PAN entity types, verify IFSC bank codes, and browse the complete Indian GST state-code directory.",
    howItWorks: [
      "Switch between GSTIN, PAN, and IFSC tabs (or view the GST State Code table below).",
      "Paste or type the identifier — lowercase letters, spaces, and hyphens are normalised automatically.",
      "Review instant validation feedback including state name, embedded PAN, entity type, and any character-confusion hints (O vs 0, I vs 1).",
      "For live registration status of an active taxpayer, follow the direct link to the official GST portal.",
    ],
    formulaText:
      "GSTIN Checksum: Map characters 0–9 and A–Z to 0–35. Multiply positions 1..14 by alternating weights 1 and 2; for each product p, add floor(p/36) + (p mod 36). Check value = (36 − (sum mod 36)) mod 36.",
    workedExample:
      "Sample GSTIN 27AAPFU0939F1ZV: State 27 = Maharashtra, Embedded PAN = AAPFU0939F (Firm/LLP), Entity Reg #1, Default 'Z', Checksum 'V' — passes mod-36 verification.",
    faqs: [
      {
        question: "Does a valid checksum prove a GSTIN or PAN is active?",
        answer:
          "No. Structural and checksum validation proves only that the number is mathematically well-formed. Always check the official GST portal's 'Search Taxpayer' tool to confirm active registration.",
      },
      {
        question: "What does the 4th letter of a PAN signify?",
        answer:
          "It identifies the holder category: P (Individual), C (Company), H (HUF), F (Firm/LLP), A (AOP), T (Trust), B (BOI), L (Local Authority), J (Artificial Juridical Person), G (Government).",
      },
      {
        question: "What does the 13th character of a GSTIN mean?",
        answer:
          "It represents the registration serial number of the same PAN within that state (1–9, then A–Z for entities with more than 9 registrations in a single state).",
      },
      {
        question: "Why do I see a warning about O vs 0 or I vs 1?",
        answer:
          "In GSTIN and PAN positions that strictly expect digits (such as state code or the 4-digit PAN sequence) or letters, typing 'O' instead of '0' or 'I' instead of '1' is a common typo.",
      },
      {
        question: "What is the format of an Indian IFSC code?",
        answer:
          "An IFSC code is 11 characters: first 4 letters identify the bank, the 5th character is always 0 (zero, reserved for future use), and the last 6 characters identify the branch.",
      },
      {
        question: "Why does IFSC show the bank name but not every branch address?",
        answer:
          "To keep the page lightweight and fast, we bundle bank code mappings locally without downloading multi-megabyte branch directories.",
      },
    ],
    relatedSlugs: ["gst-calculator", "gstr-2b-reconciliation", "invoice-generator"],
    ctaText: "Need help with GST registration, vendor KYC checks, or return compliance?",
    ctaLabel: "Ask Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "GST & TDS Interest & Late-Fee Calculator",
    slug: "gst-tds-interest-late-fee-calculator",
    shortDescription: "Compute GSTR-1/3B late fees, GST interest (late payment & wrong ITC), and TDS 234E/201(1A) interest.",
    icon: "clock",
    seo: {
      title: `GST & TDS Interest and Late-Fee Calculator (${YEAR}) | Farukh Khan`,
      description:
        "Calculate GST late fees for GSTR-1 and GSTR-3B, GST interest on delayed payment or wrong ITC, and TDS interest & Section 234E late return fees.",
    },
    heading: { lead: "GST & TDS", accent: "Interest & Late Fee" },
    lead: "Estimate statutory late fees and interest for delayed GSTR-1 / GSTR-3B filings, delayed GST tax payments, ineligible ITC reversals, and late TDS deductions, deposits, or quarterly returns.",
    howItWorks: [
      "Pick the tab you need: GST Late Fee, GST Interest, or TDS Interest & Late Fee.",
      "Enter the statutory due date (editable if an extension applies) and actual filing/payment date.",
      "Enter the nil/non-nil status, turnover band (for GST late-fee caps), or tax principal amount.",
      "View exact late days/months, per-day fee, applicable cap, interest, and total payable.",
    ],
    formulaText:
      "GST Late Fee = min(Late Days × Fee/Day, Turnover Cap). GST Interest = Principal × Rate% × Days / 365. TDS Interest = Principal × Monthly Rate% × Months (part of a month counts as a full month). Months are counted by calendar month, as TRACES does, so 30 April to 2 May is two months.",
    workedExample:
      "A non-nil GSTR-3B (turnover up to ₹1.5 Cr) filed 15 days late incurs 15 × ₹50 = ₹750 late fee (capped at ₹2,000). A ₹1,00,000 GST tax liability paid 15 days late at 18% p.a. incurs ₹1,00,000 × 18% × 15 / 365 = ₹739.73 interest.",
    faqs: [
      {
        question: "Does the due date itself count as a late day?",
        answer:
          "No. Filing or paying on the due date incurs zero late fee and zero interest. Day 1 of delay starts the day after the due date.",
      },
      {
        question: "How is GST late fee split between CGST and SGST?",
        answer:
          "For intra-state taxpayers, the total daily late fee (e.g. ₹50/day non-nil or ₹20/day nil) is split equally as half CGST and half SGST.",
      },
      {
        question: "What is the difference between 1% and 1.5% TDS interest?",
        answer:
          "1% per month (or part of a month) applies for failure to deduct TDS on time, while 1.5% per month applies from the date of deduction until actual deposit to the government.",
      },
      {
        question: "How much interest applies on wrong ITC?",
        answer:
          "18% a year, from the day the wrong ITC was used until it is reversed. The law allows up to 24%, but the Finance Act, 2022 set the rate at 18% from 1 July 2017. ITC that was only claimed and not used has no interest.",
      },
      {
        question: "How is Section 234E late fee capped on TDS returns?",
        answer:
          "Section 234E (427 in the new Act) levies ₹200 per day for delayed quarterly TDS/TCS statements, capped at the total TDS amount deductible in that statement.",
      },
      {
        question: "Can I adjust the due date if the government issued an extension?",
        answer:
          "Yes. The due date field is freely editable so you can enter any extended notification date.",
      },
      {
        question: "Is GST interest calculated on the full tax or only the cash part?",
        answer:
          "Under GST law, delayed GSTR-3B tax payment interest generally applies on the net cash liability (unless exceptions apply). Enter the relevant principal amount accordingly.",
      },
    ],
    relatedSlugs: ["compliance-calendar", "tds-calculator", "gst-calculator"],
    ctaText: "Dealing with GST notices, late-fee waivers, or TDS defaults?",
    ctaLabel: "Consult Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "GSTR-2B vs Purchase Register Reconciliation",
    slug: "gstr-2b-reconciliation",
    shortDescription: "Match GSTR-2B with your purchase register and download an Excel report of what is missing or different.",
    icon: "reconcile",
    badge: "New",
    seo: {
      title: `GSTR-2B vs Purchase Register Reconciliation Tool (Free) | Farukh Khan`,
      description:
        "Free browser-only GSTR-2B vs purchase register Excel/CSV/JSON reconciliation tool. Exact, loose, and fuzzy invoice matching with multi-sheet Excel download.",
    },
    heading: { lead: "GSTR-2B", accent: "Reconciliation" },
    lead: "Upload your GSTR-2B and your purchase register to see which invoices match, which differ in amount, and which are missing on either side. Your files stay on your computer.",
    howItWorks: [
      "Upload your GSTR-2B file (.xlsx or portal .json) and your Purchase Register (.xlsx or .csv).",
      "Check that the right columns were found (GSTIN, invoice number, date, taxable value, IGST, CGST, SGST, total).",
      "Set how small a difference to ignore (₹1 to start with), then click Match Invoices.",
      "See Matched, Amount Differs, Only in Books and Only in 2B, link any pair yourself if needed, and download the Excel report.",
    ],
    formulaText:
      "Invoices of the same GSTIN are matched in four steps: (1) same invoice number and amount; (2) same number written differently (spaces, slashes, hyphens and leading zeros are ignored); (3) a very similar number with the same amount and a close date, shown as Probable; (4) same number but a different amount, shown as Amount Differs.",
    workedExample:
      "Invoice 'INV/001' in books vs 'INV-1' in GSTR-2B with matching GSTIN and ₹0.40 rounding difference is matched automatically, because only the way the number is written is different.",
    faqs: [
      {
        question: "Do my GSTR-2B or purchase invoices get uploaded to a server?",
        answer:
          "Never. Your files are read and matched inside your own browser. Click Clear Data to remove them from the page.",
      },
      {
        question: "How large a file can the reconciliation handle?",
        answer:
          "Up to 50,000 rows in each file, and up to 25 MB.",
      },
      {
        question: "How are Credit Notes and Debit Notes handled?",
        answer:
          "They are read from the B2B-CDNR sheet of the GSTR-2B Excel file, or from the JSON file. Credit notes count as minus amounts, so they never match a normal invoice. Amended invoices (B2BA) are not matched.",
      },
      {
        question: "What happens to B2C rows with blank GSTIN?",
        answer:
          "They are left out, because GSTR-2B covers only registered suppliers. The result shows how many rows were left out.",
      },
      {
        question: "Can I manually link an unmatched invoice?",
        answer:
          "Yes. Select the invoice in Only in Books and in Only in 2B, then click Link These Two. The Excel report includes it.",
      },
      {
        question: "Does this support portal JSON exports as well as Excel?",
        answer:
          "Yes. You can upload standard GST portal GSTR-2B Excel (.xlsx) or GSTR-2B JSON files directly.",
      },
    ],
    relatedSlugs: ["gstin-pan-validator", "excel-to-tally", "gst-calculator"],
    ctaText: "Want us to run monthly GSTR-2B ITC reconciliations and follow up with vendors?",
    ctaLabel: "Hire Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Excel to Tally XML Converter",
    slug: "excel-to-tally",
    shortDescription: "Turn your Excel voucher sheet into a file Tally can import, with debit, credit and date checks.",
    icon: "tally",
    badge: "Beta",
    seo: {
      title: `Excel to Tally XML Converter (Free Vouchers Import) | Farukh Khan`,
      description:
        "Convert Sales, Purchase, Receipt, Payment, Journal & Contra spreadsheets into Tally XML in your browser. Includes sample template and voucher validation.",
    },
    heading: { lead: "Excel To", accent: "Tally XML" },
    lead: "Turn an Excel or CSV sheet of vouchers into a file you can import into Tally. Every voucher is checked for equal debit and credit, and new ledgers can be created too.",
    howItWorks: [
      "Download our sample Excel file to see the layout, or upload your own voucher sheet (Excel or CSV).",
      "Check that the right columns were found: date, voucher type, voucher number, ledger name, debit, credit and narration.",
      "Fix any voucher shown with a problem, such as unequal debit and credit or a wrong date. Those vouchers are left out of the file.",
      "Download the Tally file and import it into a backup or test company first. If some ledgers are new, import the ledger file before it.",
    ],
    formulaText:
      "Rows with the same voucher type and number become one voucher. You can leave the date and number blank on its other rows. Tally sign rule: Debit entries carry negative amounts with ISDEEMEDPOSITIVE=Yes; Credit entries carry positive amounts with ISDEEMEDPOSITIVE=No.",
    workedExample:
      "A Purchase voucher #PUR-101 with Purchase @18% (Dr ₹10,000), CGST Input (Dr ₹900), SGST Input (Dr ₹900), and ABC Traders (Cr ₹11,800) balances to ₹0 and exports as one multi-line Tally XML voucher.",
    faqs: [
      {
        question: "Why is this tool marked Beta?",
        answer:
          "Tally Prime and older Tally.ERP 9 builds differ slightly in master and GST ledger expectations. Always import the generated XML into a duplicate test company before importing into live books.",
      },
      {
        question: "Which voucher types are supported?",
        answer:
          "Sales, Purchase, Receipt, Payment, Journal, Contra, Credit Note and Debit Note, with as many ledger lines as you need. Stock and order vouchers are not supported.",
      },
      {
        question: "What if my Excel has ledgers not yet created in Tally?",
        answer:
          "Tick 'Some of these ledgers are not in my Tally yet', check the group of each new ledger, and download the ledger file. Import it under Masters before the voucher file.",
      },
      {
        question: "How are XML special characters like '&' handled?",
        answer:
          "Characters such as &, <, >, quotes, and apostrophes in party names or narrations are automatically XML-escaped so Tally won't reject the import.",
      },
      {
        question: "What date formats are accepted from Excel?",
        answer:
          "Standard Excel date cells, DD-MM-YYYY, DD/MM/YYYY, and YYYY-MM-DD strings are automatically converted to Tally's YYYYMMDD format.",
      },
      {
        question: "Does my accounting data stay private?",
        answer:
          "Yes. Conversion happens 100% in your browser — no ledger names, party balances, or XML files ever leave your device.",
      },
    ],
    relatedSlugs: ["bank-statement-cleaner", "gstr-2b-reconciliation", "excel-toolkit"],
    ctaText: "Need help setting up automated Tally workflows or cleaning backlog books?",
    ctaLabel: "Get Tally Support",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Bank Statement Cleaner",
    slug: "bank-statement-cleaner",
    shortDescription: "Turn a bank statement into a clean sheet with names, references and ledgers, and check that balances add up.",
    icon: "bank",
    badge: "New",
    seo: {
      title: `Bank Statement Cleaner for Excel & CSV (Free) | Farukh Khan`,
      description:
        "Clean Indian bank statements (Excel/CSV) in your browser: parse UPI/NEFT/IMPS narrations, verify running balances, detect duplicates, and auto-categorise ledgers.",
    },
    heading: { lead: "Bank Statement", accent: "Cleaner" },
    lead: "Turn messy bank CSV and Excel downloads into structured accounting sheets: extract UPI/NEFT/IMPS counterparties, verify running balances, flag duplicates, and tag ledgers automatically.",
    howItWorks: [
      "Upload your bank statement in .xlsx or .csv format (up to 25 MB; PDF statements are not supported).",
      "Check that the right columns were found. Separate debit and credit columns, or one amount column with Dr / Cr, both work.",
      "Set your ledger rules, for example SWIGGY goes to Staff Welfare. You can ask the browser to remember them.",
      "Look at any balance that does not add up and any possible duplicate, then download Excel, CSV or a sheet for our Excel to Tally tool.",
    ],
    formulaText:
      "Running Balance Check: Expected Balance(i) = Balance(i − 1) + Credit(i) − Debit(i). Any row differing by more than ₹0.01 is flagged for review.",
    workedExample:
      "A narration 'UPI/412345678901/DR/SWIGGY/swiggy@axis/Food Order' is parsed into Mode: UPI, Reference: 412345678901, Counterparty: SWIGGY, and matched to your 'Staff Welfare' ledger rule.",
    faqs: [
      {
        question: "Why are PDF bank statements not supported yet?",
        answer:
          "Every bank lays out its PDF differently, so amounts can be read wrongly. Download the Excel or CSV statement from net banking instead.",
      },
      {
        question: "Can it handle statements where Debit and Credit are in one column?",
        answer:
          "Yes. It handles separate Debit/Credit columns, single signed amounts (including bracketed negatives like (1,500.00)), and separate Amount + Dr/Cr indicator columns.",
      },
      {
        question: "What does the running balance check verify?",
        answer:
          "It compares each row's stated closing balance against the previous row's balance plus credits minus debits, immediately catching missing rows or shifted columns.",
      },
      {
        question: "Can I export straight into the Excel to Tally tool?",
        answer:
          "Yes. Write your bank ledger's name and click Download for Tally. Money out becomes a Payment voucher and money in a Receipt voucher. Upload that file in the Excel to Tally tool.",
      },
      {
        question: "Are my keyword categorisation rules saved?",
        answer:
          "Only if you click 'Remember my rules'. They are kept in your own browser, never on a server.",
      },
      {
        question: "Does it strip repetitive bank noise from narrations?",
        answer:
          "Yes. Extra whitespace, repeated slashes, and configurable reference noise blocks are cleaned, and the bank's original narration is kept in its own column in the download.",
      },
    ],
    relatedSlugs: ["excel-to-tally", "excel-toolkit", "gstr-2b-reconciliation"],
    ctaText: "Have months of un-reconciled bank statements to book before audit?",
    ctaLabel: "Get Bookkeeping Help",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Excel Clean-Up Toolkit",
    slug: "excel-toolkit",
    shortDescription: "Five browser-only utilities: merge sheets, split by column, deduplicate, fix dates/numbers, clean text.",
    icon: "excel",
    seo: {
      title: `Excel Clean-Up Toolkit for Accountants (Free, Browser-Only) | Farukh Khan`,
      description:
        "Five free browser-only Excel and CSV tools: merge files, split by column to ZIP, remove duplicates, fix Indian text dates & numbers, and trim/clean messy text.",
    },
    heading: { lead: "Excel Clean-Up", accent: "Toolkit" },
    lead: "Five fast spreadsheet utilities built for everyday accounting clean-up — merge exports, split by branch or party, remove duplicates, fix text dates/numbers, and scrub whitespace.",
    howItWorks: [
      "Pick any of the five specialised tools below depending on the spreadsheet task.",
      "Drop your .xlsx or .csv files locally — nothing is ever uploaded to a server.",
      "Choose the sheet and columns, and see the first 100 rows with a note of what changed.",
      "Download the finished Excel file, or a ZIP when you split into many files.",
    ],
    formulaText:
      "Each tool reads your file in the browser, makes only the change you choose, and saves a new Excel file. Your original file is never changed.",
    workedExample:
      "Use 'Split Excel by Column' on a 2,000-row ledger dump grouped by 'Branch' to download one separate .xlsx file per branch inside a single ZIP archive.",
    faqs: [
      {
        question: "Do I need Microsoft Excel installed to use these tools?",
        answer:
          "No. Everything runs right in your web browser and outputs standard .xlsx files compatible with Excel, Google Sheets, and LibreOffice.",
      },
      {
        question: "Can I mix .xlsx and .csv files in Merge Excel Files?",
        answer:
          "Yes. You can drop multiple .xlsx workbooks and .csv files together and optionally append a 'Source File' column.",
      },
      {
        question: "What does Fix Dates & Numbers handle?",
        answer:
          "It converts Indian text dates (DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY) into real Excel dates and strips commas/currency symbols from text numbers.",
      },
      {
        question: "How large a file is supported?",
        answer:
          "Each tool accepts files up to 25 MB locally inside your browser.",
      },
      {
        question: "Can I choose whether Remove Duplicates keeps the first or last row?",
        answer:
          "Yes. You can pick any combination of columns as the duplicate key and choose Keep First or Keep Last.",
      },
      {
        question: "Are my spreadsheets uploaded anywhere?",
        answer:
          "No. Files stay completely inside your browser tab's memory.",
      },
    ],
    relatedSlugs: [
      "excel-toolkit/merge-excel-files",
      "excel-toolkit/split-excel-by-column",
      "bank-statement-cleaner",
    ],
    ctaText: "Need custom Excel templates, MIS dashboards, or automation for your team?",
    ctaLabel: "Ask Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Merge Excel & CSV Files",
    slug: "excel-toolkit/merge-excel-files",
    shortDescription: "Combine multiple .xlsx and .csv files into one unified Excel sheet with optional source column.",
    icon: "excel",
    seo: {
      title: `Merge Excel & CSV Files Online Free (No Upload) | Farukh Khan`,
      description:
        "Stack multiple Excel (.xlsx) and CSV files into one clean workbook directly in your browser with optional source filename column.",
    },
    heading: { lead: "Merge Excel &", accent: "CSV Files" },
    lead: "Stack rows from multiple monthly GST exports, branch sheets, or CSV files into one unified Excel workbook without uploading anything.",
    howItWorks: [
      "Drop two or more .xlsx or .csv files into the dropzone.",
      "Choose whether to include a 'Source File' column so you can trace every row back.",
      "Review the combined row count and preview the first 100 rows.",
      "Click Download as Excel.",
    ],
    formulaText: "Columns are matched by their heading, ignoring capital letters and extra spaces, so files with a different column order still join correctly. Title rows above the headings are left out.",
    workedExample: "Merging April_Sales.csv (420 rows) and May_Sales.xlsx (390 rows) creates one 810-row workbook with matching headers.",
    faqs: [
      { question: "What if two files have columns in a different order?", answer: "Columns are matched by header name so values align under the right heading even if column positions differ." },
      { question: "Can I merge .csv and .xlsx files together?", answer: "Yes, both formats can be dropped into the same batch." },
      { question: "Does it track which file each row came from?", answer: "Yes, keep the 'which file each row came from' option ticked." },
      { question: "Which sheet is read from multi-sheet workbooks?", answer: "The first sheet of each file. If a file has more sheets, you can tick an option to join every sheet." },
      { question: "Is there any limit on file privacy?", answer: "Files are processed strictly in your browser and never sent over the network." },
      { question: "What format is the output?", answer: "A clean .xlsx file ready for Excel or Tally prep." },
    ],
    relatedSlugs: ["excel-toolkit/split-excel-by-column", "excel-toolkit/remove-duplicates", "excel-toolkit"],
    ctaText: "Need help automating monthly branch consolidations?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Split Excel by Column",
    slug: "excel-toolkit/split-excel-by-column",
    shortDescription: "Split one workbook into separate Excel files or sheets by party, state, or branch and download a ZIP.",
    icon: "excel",
    seo: {
      title: `Split Excel Sheet by Column Value to ZIP (Free) | Farukh Khan`,
      description:
        "Split any Excel or CSV table into separate .xlsx files (bundled as a ZIP) or multiple sheets in one workbook based on a column's unique values.",
    },
    heading: { lead: "Split Excel", accent: "By Column" },
    lead: "Break a master ledger, sales register, or payroll sheet into separate Excel files (packaged as a ZIP) or separate worksheet tabs grouped by any column.",
    howItWorks: [
      "Upload an .xlsx or .csv file and select the worksheet to split.",
      "Choose the column to split by, such as State, Branch or Party Name.",
      "Choose whether to export a ZIP of separate .xlsx files or one multi-tab .xlsx workbook.",
      "Preview the group counts and download instantly.",
    ],
    formulaText: "Rows are grouped by trimmed column value; blank cells go into a group named 'Blank'. Capital letters and extra spaces are ignored, so Delhi and DELHI stay together.",
    workedExample: "Splitting a 1,200-row sales sheet by 'State' creates 12 clean state-wise Excel files inside one ZIP download.",
    faqs: [
      { question: "Can I download separate files in one ZIP?", answer: "Yes, choose 'Separate Excel files (in one ZIP)' to get one Excel file per unique value." },
      { question: "Can I keep everything in one workbook with multiple tabs?", answer: "Yes, choose 'One Excel file with a sheet for each'." },
      { question: "How are invalid filename characters handled?", answer: "Characters like /, \\, :, *, ?, and brackets are safely replaced so every file opens cleanly on Windows and Mac." },
      { question: "What happens to blank cells in the split column?", answer: "Rows with empty values in the chosen column are grouped into 'Blank'." },
      { question: "Are headers repeated in every output file?", answer: "Yes, the original header row is preserved at the top of every split file or tab." },
      { question: "Does any file leave my device?", answer: "No, both Excel generation and ZIP packaging happen locally in your browser." },
    ],
    relatedSlugs: ["excel-toolkit/merge-excel-files", "excel-toolkit/remove-duplicates", "excel-toolkit"],
    ctaText: "Need branch-wise MIS reports set up for your company?",
    ctaLabel: "Talk To Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Remove Duplicates in Excel",
    slug: "excel-toolkit/remove-duplicates",
    shortDescription: "Deduplicate Excel or CSV rows by selected columns, choose keep first/last, and inspect removed rows.",
    icon: "excel",
    seo: {
      title: `Remove Duplicates from Excel & CSV Online Free | Farukh Khan`,
      description:
        "Find and remove duplicate rows in Excel or CSV by one or more key columns, keep first or last occurrence, and download the clean workbook.",
    },
    heading: { lead: "Remove", accent: "Duplicates" },
    lead: "Spot and remove duplicate invoices, GSTIN entries, or bank rows based on any combination of columns, with a clear report of exactly how many rows were dropped.",
    howItWorks: [
      "Upload your .xlsx or .csv file and select the worksheet.",
      "All columns are selected at first, which finds fully repeated rows. Keep only some, such as GSTIN and Invoice Number, to compare just those.",
      "Choose whether to keep the first occurrence or the last occurrence, and whether comparison is case-sensitive.",
      "Preview the cleaned rows and removed count, then download the deduplicated .xlsx.",
    ],
    formulaText: "Two rows are duplicates when every column you selected is the same in both. Rows where all those columns are blank are kept.",
    workedExample: "Selecting 'GSTIN' + 'Invoice No' on a 500-row purchase register flags 14 duplicate entries and exports 486 unique rows.",
    faqs: [
      { question: "Can I match duplicates across multiple columns?", answer: "Yes, check any combination of columns — for example Party Name + Invoice Number + Date." },
      { question: "Should I keep first or keep last?", answer: "Keep First preserves the earliest entry; Keep Last keeps the latest revised row if revisions were appended at the bottom." },
      { question: "Does it ignore extra leading or trailing spaces?", answer: "Yes, extra spaces are ignored, which prevents 'INV-1 ' and 'INV-1' from being treated as different." },
      { question: "Can I see which rows were removed?", answer: "Yes. The page shows how many rows were removed, and the Excel file lists them on a 'Removed Rows' sheet." },
      { question: "Is it safe for sensitive vendor lists?", answer: "Yes, all deduplication runs inside your browser with zero server calls." },
      { question: "What file types are supported?", answer: "Upload .xlsx or .csv and download a clean .xlsx file." },
    ],
    relatedSlugs: ["excel-toolkit/trim-and-clean-text", "gstr-2b-reconciliation", "excel-toolkit"],
    ctaText: "Need help cleaning master vendor or ledger data?",
    ctaLabel: "Ask Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Fix Text Dates & Numbers",
    slug: "excel-toolkit/fix-dates-and-numbers",
    shortDescription: "Convert Indian DD-MM-YYYY text dates and comma-formatted text numbers into true Excel values.",
    icon: "excel",
    seo: {
      title: `Fix Text Dates & Indian Numbers in Excel (Free) | Farukh Khan`,
      description:
        "Convert text-stored DD-MM-YYYY dates and Indian-grouped text numbers (₹1,23,456.78) into genuine numeric and date cells in Excel.",
    },
    heading: { lead: "Fix Dates &", accent: "Numbers" },
    lead: "Stop Excel formulas from breaking on text-formatted exports: convert Indian DD-MM-YYYY text dates and comma-grouped currency strings into true Excel dates and numbers.",
    howItWorks: [
      "Upload your .xlsx or .csv export and choose the sheet.",
      "Date and amount columns stored as text are selected for you. Change the selection if needed.",
      "See how many cells were fixed, and which ones could not be read.",
      "Download the fixed .xlsx workbook ready for SUM, PIVOT, or VLOOKUP.",
    ],
    formulaText: "Numbers strip ₹, INR, spaces, commas, and convert accounting parentheses (1,200) into -1200. Dates parse DD/MM/YYYY, DD-MM-YYYY, DD-Mon-YYYY, and Excel serials.",
    workedExample: "A text string '₹ 1,25,000.50' becomes numeric 125000.5 and '15/04/2026' becomes an ISO/Excel date value.",
    faqs: [
      { question: "Why do portal exports break SUM() in Excel?", answer: "Portals often export numbers as text with '₹', commas, or trailing spaces, so Excel treats them as strings and returns 0 in SUM formulas." },
      { question: "How are bracketed negative numbers handled?", answer: "Accounting negatives like '(4,500.00)' are automatically converted to -4500." },
      { question: "Can it handle DD-MM-YYYY vs MM-DD-YYYY ambiguity?", answer: "Yes, Indian DD-MM-YYYY is the default, and you can untick 'Day comes first' for US-style dates." },
      { question: "What happens to cells that can't be parsed?", answer: "Unparseable cells are left untouched and counted in the summary so nothing is silently lost." },
      { question: "Does it fix Excel 5-digit serial dates like 46123?", answer: "Yes, Excel serial numbers in date columns are converted to proper calendar dates." },
      { question: "Does this run offline in the browser?", answer: "Yes, completely locally in your browser." },
    ],
    relatedSlugs: ["excel-toolkit/trim-and-clean-text", "bank-statement-cleaner", "excel-toolkit"],
    ctaText: "Struggling with messy portal exports every month?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "Trim & Clean Text in Excel",
    slug: "excel-toolkit/trim-and-clean-text",
    shortDescription: "Strip extra spaces, non-printing characters, and standardise Title/UPPER/lower case in columns.",
    icon: "excel",
    seo: {
      title: `Trim Spaces & Clean Text in Excel Columns (Free) | Farukh Khan`,
      description:
        "Trim leading/trailing spaces, collapse multiple spaces, strip hidden non-breaking spaces, and standardise Title or UPPERCASE across Excel columns.",
    },
    heading: { lead: "Trim & Clean", accent: "Text" },
    lead: "Clean up inconsistent party names, GSTINs, and narrations: trim hidden spaces, strip non-printing characters, and standardise text casing across selected columns.",
    howItWorks: [
      "Upload your .xlsx or .csv file and select the worksheet.",
      "Pick which columns to clean (or apply to all text columns).",
      "Choose cleaning options: trim & collapse spaces, remove hidden characters, and change to capital or small letters if you want.",
      "Review how many cells were modified and download your clean .xlsx file.",
    ],
    formulaText: "Hidden characters are removed, extra spaces become one space, and letters change to the style you choose.",
    workedExample: "'  abc   traders  pvt ltd ' becomes 'Abc Traders Pvt Ltd' (Title Case) or 'ABC TRADERS PVT LTD' (UPPERCASE) cleanly.",
    faqs: [
      { question: "Why do VLOOKUPs fail even when two names look identical?", answer: "Hidden trailing spaces or non-breaking spaces (NBSP) from web portals often break exact string matches." },
      { question: "Can I uppercase only my GSTIN or PAN column?", answer: "Yes, select just the GSTIN/PAN column and apply UPPERCASE without changing other columns." },
      { question: "Are numeric columns left untouched?", answer: "Yes, numbers and dates remain unaffected unless selected or stored as text." },
      { question: "Does it show how many cells changed?", answer: "Yes, the summary displays the exact count of modified cells before download." },
      { question: "Can I clean CSV files too?", answer: "Yes, upload CSV or XLSX and download the cleaned .xlsx." },
      { question: "Is my data kept private?", answer: "Yes, 100% client-side in your browser." },
    ],
    relatedSlugs: ["excel-toolkit/remove-duplicates", "excel-toolkit/fix-dates-and-numbers", "excel-toolkit"],
    ctaText: "Need help cleaning vendor or customer masters before GST/Tally migration?",
    ctaLabel: "Ask Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    isFileTool: true,
  },
  {
    title: "GST Invoice Generator",
    slug: "invoice-generator",
    shortDescription: "Create clean A4 GST tax invoices with auto CGST/SGST or IGST split, amount in words & PDF print.",
    icon: "invoice",
    seo: {
      title: `Free GST Invoice Generator (A4 PDF & Excel, ${YEAR}) | Farukh Khan`,
      description:
        "Create professional Indian GST tax invoices in your browser: automatic CGST+SGST or IGST split, HSN/SAC lines, round-off, amount in words, and A4 PDF print.",
    },
    heading: { lead: "GST Invoice", accent: "Generator" },
    lead: "Fill in your details and get a clean A4 GST invoice. The tool works out CGST + SGST or IGST, rounds the total, writes the amount in words, and saves the invoice as a PDF or an Excel file.",
    howItWorks: [
      "Clear the sample details, then fill in your business name, address, GSTIN and logo. Everything stays in your browser.",
      "Add the buyer. The place of supply comes from the buyer's GSTIN (you can change it), and it decides between CGST + SGST and IGST.",
      "Add each item with its HSN/SAC code, quantity, unit, rate, discount and GST rate.",
      "See the finished invoice below the form, then click 'Print / Save as PDF' or 'Download Invoice as Excel'.",
    ],
    formulaText:
      "Line Taxable = Qty × Rate × (1 − Discount%/100). Same state: CGST and SGST are each Taxable × half the GST rate. Another state: IGST = Taxable × GST rate. Optional round-off adjusts Grand Total to nearest ₹1.",
    workedExample:
      "A Haryana supplier (06) billing a Delhi client (07) for 10 units @ ₹1,000 with 18% GST produces ₹10,000 taxable + ₹1,800 IGST = ₹11,800 ('Eleven Thousand Eight Hundred Rupees Only').",
    faqs: [
      {
        question: "Does this tool generate government e-invoices (IRN and QR code)?",
        answer:
          "No. This is a plain GST tax invoice maker. Businesses above the e-invoicing turnover threshold must generate IRN and signed QR codes via the IRP/GST portal.",
      },
      {
        question: "How does it decide between CGST + SGST and IGST?",
        answer:
          "It compares the 2-digit state code from your Seller GSTIN (or selected seller state) against the Place of Supply state. Matching states trigger CGST + SGST; different states trigger IGST.",
      },
      {
        question: "Can I upload my company logo?",
        answer:
          "Yes. Your logo stays in your browser (it is never uploaded) and appears at the top of the printed invoice and PDF. The Excel file does not carry the logo.",
      },
      {
        question: "Can I save my seller and bank details for future invoices?",
        answer:
          "Yes. Click 'Save my business details for next time'. Your business details, logo, bank details and terms are kept in this browser only, and are filled in when you come back.",
      },
      {
        question: "How do I save the invoice as a PDF?",
        answer:
          "Click 'Print / Save as PDF' and select 'Save as PDF' as the destination in your browser's print dialog. Only the invoice is printed, and the PDF is named after your invoice number.",
      },
      {
        question: "Can I also download the invoice in Excel?",
        answer:
          "Yes. Click 'Download Invoice as Excel' to get the full invoice in one sheet: seller, buyer, items, GST, totals, bank details and terms.",
      },
    ],
    relatedSlugs: ["amount-in-words", "gst-calculator", "gstin-pan-validator"],
    ctaText: "Need help setting up GST-compliant billing, e-way bills, or monthly GSTR-1?",
    ctaLabel: "Talk To Farukh",
    updatedAt: "2026-04-01",
    status: "live",
  },
  {
    title: "Depreciation Calculator",
    slug: "depreciation-calculator",
    shortDescription: "Calculate Income Tax Act block WDV (half-rate rule) & Companies Act SLM/WDV asset schedules.",
    icon: "depreciation",
    seo: {
      title: `Depreciation Calculator — Income Tax & Companies Act | Farukh Khan`,
      description:
        "Free Indian depreciation calculator for Income Tax Act block-of-assets WDV (with <180 days half-rate rule) and Companies Act Schedule II SLM/WDV multi-year schedules.",
    },
    heading: { lead: "Depreciation", accent: "Calculator" },
    lead: "Generate multi-year depreciation schedules under both the Income Tax Act (block-of-assets WDV with the 180-day half-rate rule) and the Companies Act (SLM or WDV by useful life).",
    howItWorks: [
      "Choose between Income Tax Act (Block WDV) and Companies Act (SLM / WDV) tabs.",
      "For Income Tax: pick an asset block, enter Opening WDV, Additions (with put-to-use dates), Deletions/Sale proceeds, and number of years.",
      "For Companies Act: select an asset class (or enter your own useful life), then enter Cost, Residual %, Purchase Date, and SLM or WDV method.",
      "Inspect the year-by-year schedule table and export to Excel, copy, or print.",
    ],
    formulaText:
      "Income Tax Block: Closing WDV = Opening WDV + Additions − Deletions − Depreciation (additions put to use < 180 days in FY receive half the block rate in year 1). Companies Act SLM = (Cost − Residual) / Useful Life; WDV rate r = 1 − (Residual / Cost)^(1/Life).",
    workedExample:
      "Computers (40% IT block) with ₹1,00,000 Opening WDV and ₹50,000 added on 15 Nov (used < 180 days) get 40% on ₹1,00,000 (₹40,000) + 20% on ₹50,000 (₹10,000) = ₹50,000 depreciation and ₹1,00,000 Closing WDV.",
    faqs: [
      {
        question: "When does the half-rate (50%) rule apply under the Income Tax Act?",
        answer:
          "If a newly acquired asset is put to use for less than 180 days during the financial year of acquisition, only half of the normal block depreciation rate is allowed on that addition in that year.",
      },
      {
        question: "Can an Income Tax asset block's Closing WDV go negative?",
        answer:
          "No. If sale proceeds exceed Opening WDV plus additions, the block WDV becomes zero (and short-term capital gain rules may apply).",
      },
      {
        question: "How is Companies Act WDV rate derived from useful life?",
        answer:
          "The effective WDV rate is computed from Cost, Residual Value (typically 5%), and Useful Life using r = 1 − (Residual / Cost)^(1 / Useful Life).",
      },
      {
        question: "Does Companies Act mode apply pro-rata depreciation in year 1?",
        answer:
          "Yes. Year 1 depreciation is pro-rated by actual calendar days from the purchase/put-to-use date until 31 March of that financial year.",
      },
      {
        question: "Does SLM depreciation ever exceed Cost minus Residual Value?",
        answer:
          "No. Cumulative depreciation across the asset's life is capped at Cost minus Residual Value.",
      },
      {
        question: "Can I export the multi-year schedule to Excel?",
        answer:
          "Yes. Click 'Download as Excel' to save the complete year-by-year schedule for audit working papers.",
      },
    ],
    relatedSlugs: ["income-tax-calculator", "excel-to-tally", "gst-calculator"],
    ctaText: "Need help preparing fixed asset registers and tax audit schedules?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-04-01",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "EMI Calculator",
    slug: "emi-calculator",
    shortDescription:
      "Monthly loan EMI, total interest and a full repayment schedule for home, car and personal loans.",
    icon: "gst",
    seo: {
      title: "EMI Calculator — Home, Car & Personal Loan | Farukh Khan",
      description:
        "Free EMI calculator for India. Enter the loan amount, interest rate and tenure to see your monthly EMI, total interest, and a year-by-year repayment schedule. Download it as Excel.",
    },
    heading: { lead: "EMI", accent: "Calculator" },
    lead: "Work out the monthly EMI on any home, car, business or personal loan, see how much interest you will pay in total, and download the full month-by-month repayment schedule.",
    howItWorks: [
      "Enter the loan amount, the yearly interest rate and the tenure in years or months.",
      "Read your monthly EMI, total interest and total payment instantly.",
      "Check the year-by-year summary to see how much of each year goes to principal and interest.",
      "Download the full month-by-month schedule as an Excel file.",
    ],
    formulaText:
      "EMI = P × i × (1 + i)^n ÷ ((1 + i)^n − 1), where P is the loan amount, i is the monthly rate (yearly rate ÷ 12 ÷ 100) and n is the number of monthly instalments.",
    workedExample:
      "A loan of ₹25,00,000 at 8.75% for 20 years has a monthly EMI of about ₹22,093. Over 20 years you pay about ₹53.0 lakh in total, so roughly ₹28.0 lakh of it is interest.",
    faqs: [
      {
        question: "How is the EMI calculated?",
        answer:
          "It uses the reducing-balance formula. Interest each month is charged on the outstanding balance, so early EMIs are mostly interest and later EMIs are mostly principal.",
      },
      {
        question: "Does a lower tenure save money?",
        answer:
          "Yes. A shorter tenure raises the EMI but cuts the total interest a lot. Try changing the tenure to compare.",
      },
      {
        question: "Does this include processing fees or insurance?",
        answer:
          "No. It covers only principal and interest. Processing fees, insurance and other charges come on top and vary by lender.",
      },
      {
        question: "Is the interest rate fixed?",
        answer:
          "The calculator assumes one rate for the whole tenure. For floating-rate loans the EMI or tenure changes when the lender changes the rate.",
      },
      {
        question: "Can I claim tax benefit on a loan?",
        answer:
          "Home-loan interest and principal may qualify for deductions under the old tax regime (Section 24(b) and 80C). Speak to a tax professional for your case.",
      },
    ],
    relatedSlugs: [
      "sip-fd-calculator",
      "income-tax-calculator",
      "hra-salary-calculator",
    ],
    ctaText: "Need help planning loans, tax deductions or business finances?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-12-04",
    status: "live",
  },
  {
    title: "SIP & FD Calculator",
    slug: "sip-fd-calculator",
    shortDescription:
      "Estimate SIP maturity with yearly step-up, and fixed deposit maturity with quarterly or monthly compounding.",
    icon: "tax",
    seo: {
      title: "SIP & FD Calculator — Maturity Value | Farukh Khan",
      description:
        "Free SIP and FD calculator for India. See the expected value of a monthly SIP (with yearly step-up) and the maturity amount of a fixed deposit with quarterly compounding.",
    },
    heading: { lead: "SIP & FD", accent: "Calculator" },
    lead: "Estimate what a monthly SIP could grow to, or what a fixed deposit will pay on maturity. Change the amount, rate and time to compare your options.",
    howItWorks: [
      "Pick SIP or FD at the top.",
      "For SIP, enter the monthly amount, the expected yearly return, the time period and an optional yearly step-up.",
      "For FD, enter the deposit, the rate, the tenure in months and how often interest compounds.",
      "Read the invested amount, returns and maturity value. SIP also shows a year-by-year table.",
    ],
    formulaText:
      "SIP value: each month, balance = (balance + instalment) × (1 + r ÷ 12). FD maturity = P × (1 + r ÷ n)^(n × t), where n is the number of compounding periods a year and t is the tenure in years.",
    workedExample:
      "A SIP of ₹10,000 a month for 10 years at 12% invests ₹12,00,000 and grows to about ₹23.2 lakh. A ₹5,00,000 FD at 7% for 3 years compounding quarterly matures at about ₹6,15,700.",
    faqs: [
      {
        question: "Are SIP returns guaranteed?",
        answer:
          "No. Mutual fund returns depend on the market. The calculator shows an illustration at the rate you enter.",
      },
      {
        question: "What is a SIP step-up?",
        answer:
          "A step-up raises your monthly SIP by a fixed percent every year, which usually grows the corpus much faster as your income grows.",
      },
      {
        question: "How often do banks compound FD interest?",
        answer:
          "Most banks compound FD interest quarterly. Some offer monthly payout, which is not the same as compounding. Pick the option your bank uses.",
      },
      {
        question: "Is FD interest taxable?",
        answer:
          "Yes. FD interest is added to your income and taxed at your slab rate, and banks may deduct TDS once interest crosses their annual limit.",
      },
      {
        question: "Does this show inflation-adjusted value?",
        answer:
          "No. Values are in today’s rupees at the end of the period, not adjusted for inflation.",
      },
    ],
    relatedSlugs: [
      "emi-calculator",
      "income-tax-calculator",
      "capital-gains-calculator",
    ],
    ctaText: "Want help planning investments and your tax?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-12-04",
    status: "live",
  },
  {
    title: "HRA & Salary (CTC) Calculator",
    slug: "hra-salary-calculator",
    shortDescription:
      "Find your HRA tax exemption, and turn your CTC into monthly in-hand salary before income tax.",
    icon: "tax",
    seo: {
      title: "HRA & Salary (CTC to In-hand) Calculator | Farukh Khan",
      description:
        "Free HRA exemption calculator and CTC to in-hand salary calculator for India. See the exempt and taxable HRA, and your monthly take-home with PF and professional tax.",
    },
    heading: { lead: "HRA & Salary", accent: "Calculator" },
    lead: "Calculate how much of your HRA is exempt from tax, and see what your CTC works out to in monthly in-hand salary after PF and professional tax.",
    howItWorks: [
      "Choose HRA Exemption or CTC to In-hand Salary at the top.",
      "For HRA, enter basic + DA, HRA received and rent paid per month, and choose the year and your city.",
      "For CTC, enter your annual CTC, the basic and HRA percentages, how PF is calculated and professional tax.",
      "Read the exempt HRA or the monthly take-home and the full breakdown.",
    ],
    formulaText:
      "HRA exempt = least of (1) actual HRA received, (2) rent paid − 10% of basic + DA, (3) 50% of basic + DA in the eight listed cities or 40% elsewhere. In-hand = CTC − employer PF − employee PF − professional tax (before income tax).",
    workedExample:
      "With basic + DA of ₹50,000, HRA of ₹20,000 and rent of ₹18,000 a month in Delhi: limits are ₹2,40,000, ₹1,56,000 (rent less 10%) and ₹3,00,000, so ₹1,56,000 a year is exempt and ₹84,000 is taxable.",
    faqs: [
      {
        question: "Is HRA exemption available in the new tax regime?",
        answer: "No. HRA exemption is available only under the old tax regime.",
      },
      {
        question: "Which cities get the 50% HRA limit?",
        answer:
          "From FY 2026-27: Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad. For FY 2025-26 only the first four. Every other city is at 40%.",
      },
      {
        question: "Do I need rent receipts?",
        answer:
          "Yes. Keep rent receipts and a rent agreement. If yearly rent is above ₹1,00,000, the landlord’s PAN is required.",
      },
      {
        question: "Why is in-hand salary lower than CTC?",
        answer:
          "CTC includes the employer’s PF contribution and other benefits that are not paid out monthly, and your own PF, professional tax and income tax are deducted.",
      },
      {
        question: "Does this include income tax?",
        answer:
          "No. It shows take-home before TDS. Use the Income Tax Calculator for the tax your employer will deduct.",
      },
    ],
    relatedSlugs: ["income-tax-calculator", "emi-calculator", "tds-calculator"],
    ctaText: "Need help with salary structuring or filing your return?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-12-04",
    status: "live",
  },
  {
    title: "Capital Gains Tax Calculator",
    slug: "capital-gains-calculator",
    shortDescription:
      "Tax on profit from selling shares, mutual funds, property or gold, with short and long-term rules.",
    icon: "tax",
    seo: {
      title:
        "Capital Gains Tax Calculator — Shares, Property & Gold | Farukh Khan",
      description:
        "Free capital gains tax calculator for India. Find short-term and long-term gains tax on shares, equity funds, property and gold, with the annual equity exemption and cess.",
    },
    heading: { lead: "Capital Gains", accent: "Tax Calculator" },
    lead: "See how much tax you may owe when you sell shares, equity mutual funds, property, gold or other assets, and how long you must hold them for the lower long-term rate.",
    howItWorks: [
      "Choose what you sold: shares and equity funds, or property, gold and other assets.",
      "Enter the purchase price, sale price, expenses and how many months you held it.",
      "For short-term gains on other assets, enter your slab rate.",
      "Read the gain, the tax, the 4% cess and the money left after tax.",
    ],
    formulaText:
      "Gain = sale price − purchase price − expenses. Listed equity: short-term (12 months or less) 20%; long-term 12.5% on gains above ₹1,25,000 a year. Other assets: long-term (more than 24 months) 12.5% without indexation; short-term at slab rate. Plus 4% cess.",
    workedExample:
      "Shares bought for ₹5,00,000 and sold for ₹8,00,000 after 18 months give a gain of ₹3,00,000. After the ₹1,25,000 exemption, ₹1,75,000 is taxed at 12.5% = ₹21,875, plus 4% cess = ₹22,750.",
    faqs: [
      {
        question: "When is a gain long-term?",
        answer:
          "Listed shares and equity funds: held for more than 12 months. Property, gold and most other assets: more than 24 months.",
      },
      {
        question: "What is the ₹1,25,000 exemption?",
        answer:
          "Long-term gains on listed equity and equity funds up to ₹1,25,000 in a financial year are exempt. It applies to your total of such gains in the year, not per sale.",
      },
      {
        question: "Does this include indexation?",
        answer:
          "No. Current rules tax long-term gains at 12.5% without indexation. For land or a house bought before 23 July 2024, a resident individual or HUF can choose 20% with indexation if that is lower; this calculator does not work that out.",
      },
      {
        question: "Can I save tax by reinvesting?",
        answer:
          "Sections like 54, 54EC and 54F can exempt gains if you reinvest in specified assets. This calculator does not apply them.",
      },
      {
        question: "Are losses useful?",
        answer:
          "Yes. Capital losses can be set off against capital gains and carried forward for 8 years if you file your return on time.",
      },
    ],
    relatedSlugs: [
      "income-tax-calculator",
      "sip-fd-calculator",
      "depreciation-calculator",
    ],
    ctaText: "Need help with capital gains and your tax return?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-12-04",
    status: "live",
    usesTaxConfig: true,
  },
  {
    title: "TDS Rate Finder",
    slug: "tds-rate-finder",
    shortDescription:
      "Search any payment and see the TDS section, rate, limit and deposit due date.",
    icon: "tds",
    seo: {
      title: "TDS Rate Finder — Section, Rate & Limit | Farukh Khan",
      description:
        "Free TDS rate finder for India. Search rent, contractor, professional fees, property or commission to see the TDS section, rate for individuals, companies and no PAN, threshold and due date.",
    },
    heading: { lead: "TDS Rate", accent: "Finder" },
    lead: "Not sure which TDS section applies? Type the kind of payment and see the section, the rate for different payees, the annual limit, when to deposit and which return to file.",
    howItWorks: [
      "Type the kind of payment, such as rent, contractor, commission or professional fees.",
      "Open the matching section card.",
      "Check the rate for an individual or HUF, a company or firm, and a payee without PAN.",
      "Note the limit, the deposit date and the quarterly return form.",
    ],
    formulaText:
      "TDS = payment amount × rate for the section. Deduction starts once the payment crosses the section’s limit (per payment or in a year). Without PAN the higher rate applies.",
    workedExample:
      "Professional fees of ₹60,000 in a year to a consultant fall under 194J at 10%. TDS is ₹6,000 and it is deposited by the 7th of the next month.",
    faqs: [
      {
        question: "How do I know which section applies?",
        answer:
          "It depends on the nature of the payment. Search by the kind of payment and read the description on each card.",
      },
      {
        question: "What if the payee has no PAN?",
        answer:
          "A higher rate (usually 20%) applies if the payee does not give a PAN.",
      },
      {
        question: "Does the limit apply to each payment?",
        answer:
          "Some sections apply the limit to each payment, rent to each month, and most to the total in a year. The card tells you which.",
      },
      {
        question: "Where do I calculate the TDS amount?",
        answer:
          "Use the TDS Calculator, which also works out the net payable to the party.",
      },
      {
        question: "Are these rates final?",
        answer:
          "They are estimates that a Chartered Accountant has not reviewed yet. Always confirm with the latest notification before deducting.",
      },
    ],
    relatedSlugs: [
      "tds-calculator",
      "compliance-calendar",
      "gst-tds-interest-late-fee-calculator",
    ],
    ctaText: "Need help with TDS deduction, deposits and returns?",
    ctaLabel: "Contact Farukh",
    updatedAt: "2026-12-04",
    status: "live",
    usesTaxConfig: true,
  },
];

export function getToolBySlug(slug: string): ToolDoc | undefined {
  return defaultTools.find((t) => t.slug === slug);
}
