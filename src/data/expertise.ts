import type { ExpertisePageData } from "@/types/expertise";

/**
 * Default Expertise-page content (mirrors the Figma copy).
 * Used as the fallback when Sanity has no document yet, and as the seed source for `npm run seed:expertise`.
 * The Figma only shows the Income Tax tab and the first FAQ answer; the other tabs and answers were written
 * to match and should be reviewed by the owner.
 */
const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });
const logo = (src: string, alt: string, width: number, height: number) => ({ image: { src, alt, width, height } });

export const expertiseData: ExpertisePageData = {
  seo: {
    title: "Accounting, GST, TDS & Income Tax Services in Hisar | Farukh Khan",
    description:
      "End-to-end accounting and tax services from Farukh Khan, Hisar: income tax (ITR) filing, GST returns, TDS, bookkeeping, accounts payable and receivable, handled accurately and on time.",
  },

  hero: {
    texture: decor("/images/expertise/hero-leaf.jpg", 1200, 1200),
    heading: { lead: "Financial Expertise.", accent: "Practical Solutions." },
    description:
      "From everyday accounting to complex tax compliance, I provide reliable financial solutions that keep your business organized, compliant, and ready for growth.",
    cta: { label: "Explore My Services", href: "#services" },
    logos: [
      logo("/images/expertise/logo-busy.png", "Busy accounting software", 240, 240),
      logo("/images/expertise/logo-efiling.png", "Income Tax e-Filing portal", 300, 180),
      logo("/images/expertise/logo-zoho-books.png", "Zoho Books", 300, 300),
      logo("/images/expertise/logo-tally.png", "Tally Prime", 300, 251),
      logo("/images/expertise/logo-excel.png", "Microsoft Excel", 240, 247),
      logo("/images/expertise/logo-gstn.png", "GST Network (GSTN) portal", 300, 191),
      logo("/images/expertise/logo-zoho.png", "Zoho", 200, 200),
      logo("/images/expertise/logo-excel.png", "Microsoft Excel", 240, 247),
    ],
    usedTools: {
      title: "Used Tools",
      chips: [
        { label: "Tally Prime" },
        { label: "Zoho Books" },
        { label: "MS Excel (Advanced)" },
        { label: "GST Portal" },
        { label: "Income Tax e-Filing" },
        { label: "Busy" },
        { label: "E-Invoice / E-Way Bill Portal" },
      ],
    },
  },

  services: {
    heading: { lead: "End-To-End Financial\nSolutions,", accent: "Under One Roof." },
    description:
      "Comprehensive accounting and taxation services designed to simplify financial responsibilities and support better business decisions.",
    items: [
      {
        tab: "Income Tax",
        number: "01",
        title: "Income Tax",
        text: "Simplifying income tax compliance with accurate calculations, organized documentation, and timely return filing.",
        checklist: ["ITR Filing", "Tax Computation", "AIS & 26AS Reconciliation", "Advance Tax"],
        image: { src: "/images/expertise/service-income-tax.jpg", alt: "Stack of coins and a calculator with TAX dice, representing income tax planning", width: 1000, height: 754 },
        ctaLabel: "Get help with this",
        ctaHref: "/#contact",
      },
      {
        tab: "GST",
        number: "02",
        title: "GST",
        text: "Keeping your GST registration, returns, and input tax credit accurate, reconciled, and filed before every deadline.",
        checklist: ["GST Registration", "GSTR-1 & GSTR-3B Filing", "GSTR-2B & ITC Reconciliation", "E-Invoice & E-Way Bill"],
        image: { src: "/images/home/service-gst.png", alt: "GST registration and return filing", width: 524, height: 510 },
        ctaLabel: "Get help with this",
        ctaHref: "/#contact",
      },
      {
        tab: "TDS",
        number: "03",
        title: "TDS",
        text: "Deducting at the right rate, depositing on time, and filing clean quarterly returns for every payee.",
        checklist: ["Section & Rate Check", "Timely Challan Deposit", "Quarterly TDS Returns", "Form 16 / 16A"],
        image: { src: "/images/home/service-tds.png", alt: "TDS return filing and compliance", width: 524, height: 510 },
        ctaLabel: "Get help with this",
        ctaHref: "/#contact",
      },
      {
        tab: "Bookkeeping",
        number: "04",
        title: "Bookkeeping",
        text: "Daily records that stay accurate, reconciled, and ready for tax, audit, and the decisions you make every month.",
        checklist: ["Daily Voucher Entries", "Bank Reconciliation", "Month-End Closing", "P&L and Balance Sheet"],
        image: { src: "/images/home/service-bookkeeping.jpg", alt: "Bookkeeping and bank reconciliation on a laptop spreadsheet", width: 524, height: 510 },
        ctaLabel: "Get help with this",
        ctaHref: "/#contact",
      },
      {
        tab: "Accounts Payable",
        number: "05",
        title: "Accounts Payable",
        text: "Paying vendors correctly and on time, with TDS handled and every ledger agreeing with your suppliers.",
        checklist: ["Vendor Bill Processing", "Payment Runs", "TDS on Payments", "Vendor Ledger Reconciliation"],
        image: { src: "/images/home/service-accounts-payable.jpg", alt: "Accounts payable: vendor invoices and payment runs", width: 524, height: 510 },
        ctaLabel: "Get help with this",
        ctaHref: "/#contact",
      },
      {
        tab: "Accounts Receivable",
        number: "06",
        title: "Accounts Receivable",
        text: "Invoicing promptly, following up politely, and keeping a clear view of who owes what and for how long.",
        checklist: ["Invoicing", "Collection Follow-ups", "Ageing Reports", "Customer Reconciliation"],
        image: { src: "/images/home/service-accounts-receivable.jpg", alt: "Accounts receivable: invoicing and collection follow-ups", width: 524, height: 510 },
        ctaLabel: "Get help with this",
        ctaHref: "/#contact",
      },
    ],
  },

  process: {
    rays: decor("/images/home/hero-bg.png", 1126, 567),
    heading: { lead: "From Financial\nRecords to", accent: "Reliable Results." },
    description: "A structured approach to keeping your finances accurate, organized, and on track.",
    paper: decor("/images/expertise/paper.svg", 139, 162),
    paperBadge: decor("/images/expertise/paper-badge.svg", 26, 26),
    icons: [decor("/images/expertise/step-2.svg", 139, 161), decor("/images/expertise/step-3.svg", 143, 161), decor("/images/expertise/step-4.svg", 139, 161)],
    steps: [
      { label: "Step 1", title: "Understand", text: "Identify your financial needs and business requirements." },
      { label: "Step 2", title: "Review", text: "Analyze existing records, documents, and compliance status." },
      { label: "Step 3", title: "Organise", text: "Reconcile accounts, correct entries, and structure records so every figure is easy to verify." },
      { label: "Step 4", title: "Deliver", text: "File returns and share clear reports on time, with ongoing support after." },
    ],
  },

  faq: {
    heading: { lead: "Questions I Hear", accent: "Every Week." },
    description: "Search or pick a question and the answer appears on the notepad.",
    items: [
      {
        question: "What documents do I need to file my ITR?",
        answer:
          "Start with Form 16 if you are salaried, then your AIS and Form 26AS from the income tax portal. Add bank statements and interest certificates, capital gains statements from your broker or fund house, and proof of any deductions you plan to claim. I match everything against the AIS before filing, so the return agrees with what the department already sees.",
      },
      {
        question: "Why doesn't my GSTR-2B match my purchase books?",
        answer:
          "Usually it is timing, a supplier who has not filed yet, a typing difference in the invoice number or GSTIN, or a credit note posted on only one side. I reconcile the two line by line, list what is missing or different, and follow up so you claim only the credit you are entitled to.",
      },
      {
        question: "What happens if a TDS payment or return is late?",
        answer:
          "Late deposit attracts interest every month or part of a month, and a late return attracts a daily fee until it is filed. Both can be reduced by acting quickly. Send me the details and I will work out what is due and regularise it.",
      },
      {
        question: "How often should my books be updated?",
        answer:
          "Ideally weekly, and at the very least monthly. Regular updates make GST and TDS filing straightforward, show you your real position, and remove the year-end rush.",
      },
      {
        question: "Can you take over books that are already behind?",
        answer:
          "Yes. I start by reviewing what exists, then catch up month by month, reconcile bank and tax records, and hand back clean books with a clear list of anything still open.",
      },
      {
        question: "Do you also handle payroll?",
        answer:
          "I can help with salary calculation, TDS on salary, and the related returns for small teams. For larger payroll needs I will tell you honestly if a dedicated service would suit you better.",
      },
    ],
    footerLink: { label: "Still unsure? Send me your question", href: "/#contact" },
  },
};
