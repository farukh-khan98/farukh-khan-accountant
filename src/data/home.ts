import type { HomePageData } from "@/types/home";

/**
 * Default homepage content (mirrors the Figma copy).
 * Used as the fallback when Sanity is not configured / has no document yet,
 * and as the seed source for `npm run seed`.
 */
const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });

export const homeData: HomePageData = {
  hero: {
    bgImage: decor("/images/home/hero-bg.png", 1125, 566),
    heading: { lead: "Beyond Numbers, Building", accent: "Financial Confidence." },
    description:
      "I run the full accounting cycle, from daily bookkeeping to filing returns. Income Tax, GST, TDS, payables and receivables, handled accurately and on time.",
    cta: { label: "Get In Touch", href: "#contact" },
    stats: [
      { value: "8+", label: "Years in accounting" },
      { value: "6", label: "Core compliance areas" },
      { value: "End-to-end", label: "Books to balance sheet" },
      { value: "Innovaft", label: "Finance lead" },
    ],
    portrait: { src: "/images/home/hero-card.png", alt: "Farukh Khan, accountant in Hisar, Haryana", width: 587, height: 649 },
    badge: "Farukh Khan",
    survey: {
      title: "How satisfied are you?",
      rows: [
        { label: "Very Satisfied", percent: 77, color: "#00bf6c" },
        { label: "Somewhat satisfied", percent: 55, color: "#4059fa" },
        { label: "Neutral", percent: 39, color: "#fb9d31" },
        { label: "Very Dissatisfied", percent: 14, color: "#f83434" },
      ],
    },
    chat: {
      title: "Tell us what you want...",
      message:
        "Get expert assistance with tax filing, GST, bookkeeping, and financial planning. We're here to make managing your finances simple and stress-free.",
    },
  },

  logoStrip: {
    logos: [
      { src: "/images/logos/logo-1.png", alt: "Kotak Bank logo", width: 155, height: 46 },
      { src: "/images/logos/logo-2.png", alt: "Citi logo", width: 71, height: 46 },
      { src: "/images/logos/logo-3.png", alt: "Yes Bank logo", width: 167, height: 39 },
      { src: "/images/logos/logo-4.png", alt: "Ramsons Stainless logo", width: 319, height: 46 },
      { src: "/images/logos/logo-5.png", alt: "State Bank of India logo", width: 82, height: 46 },
      { src: "/images/logos/logo-6.png", alt: "Axis Bank logo", width: 178, height: 46 },
    ],
  },

  about: {
    bgImage: decor("/images/home/about-bg.png", 1125, 566),
    heading: { lead: "Books That\nReconcile.", accent: "Deadlines Met Early." },
    intro:
      "**I'm Farukh Khan**, an accountant who handles the complete finance cycle. At Innovaft, a software company, I manage finance: compliance, vendor and client accounts, and the monthly reports the founders use to make decisions.",
    photo: { src: "/images/home/about-photo.png", alt: "Accountant Farukh Khan working on GST and tax filing on his laptop", width: 614, height: 460 },
    body:
      "My work covers the full stack of Indian compliance for businesses and individuals: income tax, GST, TDS, and the bookkeeping underneath them that makes every return easy to defend.",
    points: [
      { icon: "countdown", title: "Accuracy first", text: "Every ledger reconciled to the bank, every return matched to the books." },
      { icon: "clock", title: "Always on time", text: "A due-date calendar for every filing, finished before the deadline." },
      { icon: "report", title: "Clear reporting", text: "Plain monthly numbers that founders can read in five minutes." },
    ],
  },

  services: {
    ringImage: decor("/images/home/ring-services.svg", 349, 349),
    heading: { lead: "End-To-End\nAccounting,", accent: "In Six Parts" },
    description: "From the first voucher entry to the final return, one person who understands how each piece affects the others.",
    cta: { label: "Explore All", href: "#expertise" },
    items: [
      {
        title: "Income Tax",
        text: "ITR filing, tax planning, advance tax and responses to notices for individuals and businesses.",
        image: { src: "/images/home/service-income-tax.png", alt: "Income tax return (ITR) filing and tax planning", width: 262, height: 255 },
      },
      {
        title: "GST",
        text: "Registration, monthly and annual returns, ITC reconciliation, e-invoicing and e-way bills.",
        image: { src: "/images/home/service-gst.png", alt: "GST registration and return filing", width: 262, height: 255 },
      },
      {
        title: "TDS",
        text: "Deduction at the right rate, timely deposit, quarterly returns and Form 16/16A for every payee.",
        image: { src: "/images/home/service-tds.png", alt: "TDS return filing and compliance", width: 262, height: 255 },
      },
      {
        title: "Bookkeeping",
        text: "Daily entries, bank reconciliation, month-end close, P&L and balance sheet.",
        image: { src: "/images/home/service-bookkeeping.jpg", alt: "Bookkeeping and bank reconciliation on a laptop spreadsheet", width: 262, height: 255 },
      },
      {
        title: "Accounts Payable",
        text: "Vendor bills, payment runs, TDS on payments and vendor ledger reconciliation.",
        image: { src: "/images/home/service-accounts-payable.jpg", alt: "Accounts payable: vendor invoices and payment runs", width: 262, height: 255 },
      },
      {
        title: "Accounts Receivable",
        text: "Invoicing, collection follow-ups, ageing reports and customer reconciliation.",
        image: { src: "/images/home/service-accounts-receivable.jpg", alt: "Accounts receivable: invoicing and collection follow-ups", width: 262, height: 255 },
      },
    ],
  },

  experience: {
    chartImage: decor("/images/home/career-chart.svg", 1295, 890),
    heading: { lead: "Where I've", accent: "Kept\nThe Books" },
    description:
      "A journey of professional growth, hands-on accounting experience, and financial expertise, helping businesses maintain accurate records, stay compliant, and make informed decisions.",
    education: {
      period: "2017",
      title: "Education",
      subtitle: "Commerce & Financial Studies",
      description: "Education and certifications go here.",
    },
    accountant: {
      period: "2017-2021",
      title: "Accountant",
      subtitle: "Accounting & Taxation Services",
      description:
        "Bookkeeping and return filing for a portfolio of small businesses and individuals. Replace this line with your real role.",
    },
    headOfFinance: {
      period: "2021-Present",
      title: "Head Of Finance",
      subtitle: "Innovaft · Software company",
      description:
        "Manage the complete finance function: books of accounts, GST and TDS compliance, vendor payments, client invoicing and collections, and monthly MIS for the founders.",
      image: { src: "/images/home/career-head.png", alt: "Farukh Khan, Head of Finance at Innovaft", width: 153, height: 116 },
      cta: { label: "Visit Innovaft", href: "#" },
    },
  },

  tools: {
    ringImage: decor("/images/home/ring-tools.svg", 672, 672),
    heading: { lead: "What I Work", accent: "In Every Day" },
    groups: [
      {
        title: "Software & Portals",
        background: decor("/images/home/tools-card-1.png", 1026, 676),
        tone: "solid",
        chips: [
          { label: "Tally Prime", x: 28.66, y: 38.71, rotate: -8.18 },
          { label: "MS Excel (Advanced)", x: 51.29, y: 48.25, rotate: -1.72 },
          { label: "Income Tax E-Filing", x: 68.76, y: 60.81, rotate: -8.97 },
          { label: "E-Invoice / E-Way Bill Portal", x: 56.25, y: 79.67, rotate: -2.63 },
          { label: "Zoho Books", x: 66.11, y: 37.03, rotate: 10.37 },
          { label: "GST Portal", x: 34.54, y: 61.68, rotate: 7.37 },
        ],
      },
      {
        title: "Working Strengths",
        background: decor("/images/home/tools-card-2.png", 1026, 676),
        tone: "glass",
        chips: [
          { label: "MIS Reporting", x: 69.99, y: 78.49, rotate: 7.08 },
          { label: "Audit Support", x: 33.99, y: 78.12, rotate: 7.74 },
          { label: "Deadline Management", x: 60.06, y: 49.06, rotate: 10.37 },
          { label: "Vendor & Client Communication", x: 53.78, y: 65.87, rotate: 1.58 },
          { label: "Reconciliation", x: 25.83, y: 53.5, rotate: -8.18 },
        ],
      },
    ],
  },

  blog: {
    readMoreLabel: "Read More →",
    heading: { lead: "Notes From", accent: "The Ledger" },
    description: "Short, practical articles on tax and bookkeeping. Coming soon.",
    cta: { label: "Explore More", href: "#insights" },
    posts: [
      {
        tag: "GST",
        title: "GSTR-2B Vs Books: A 15-Minute Monthly ITC Check",
        href: "#",
        image: { src: "/images/home/blog-1.png", alt: "ITC check checklist", width: 314, height: 289 },
      },
      {
        tag: "TDS",
        title: "TDS Due Dates Every Small Business Should Put In The Calendar",
        href: "#",
        image: { src: "/images/home/blog-2.png", alt: "Calendar with TDS due date", width: 314, height: 289 },
      },
      {
        tag: "Bookkeeping",
        title: "Five Bookkeeping Habits That Make Year-End Painless",
        href: "#",
        image: { src: "/images/home/blog-3.png", alt: "Bookkeeping checklist", width: 314, height: 289 },
      },
    ],
  },

  contact: {
    bgImage: decor("/images/home/contact-bg.png", 1125, 566),
    heading: { lead: "Let's Talk", accent: "Numbers." },
    description: "For roles, collaborations or finance questions, send a message. I reply within one working day.",
    details: [
      { type: "email", label: "Email", value: "hello@farukhkhan.com", href: "mailto:hello@farukhkhan.com" },
      { type: "linkedin", label: "LinkedIn", value: "linkedin.com/in/farukhkhan", href: "https://linkedin.com/in/farukhkhan" },
      { type: "location", label: "Location", value: "Hisar, Haryana" },
    ],
    serviceOptions: [
      "Income Tax Return (ITR) Filing",
      "GST Registration & Filing",
      "Accounting & Bookkeeping",
      "TDS Filing & Compliance",
      "Tax Planning & Consultation",
      "Financial Statements & Reporting",
      "Business Registration & Compliance",
      "Everything",
      "Other Inquiry",
    ],
    form: {
      nameLabel: "Full Name",
      emailLabel: "Email",
      serviceLabel: "What Service Do You Need?",
      servicePlaceholder: "Select a Service",
      messageLabel: "Message",
      submitLabel: "Send Message",
      sendingLabel: "Sending…",
      successMessage: "Thanks! I'll reply within one working day.",
      errorMessage: "Something went wrong. Please try again.",
      invalidMessage: "Please fix the highlighted fields.",
      nameError: "Please enter your name.",
      emailError: "Please enter a valid email.",
      serviceError: "Please choose a service.",
      messageError: "Please write a short message.",
    },
  },

  site: {
    errorPages: {
      notFound: {
        code: "404",
        heading: { lead: "This Page Doesn't", accent: "Add Up." },
        description:
          "The page you're looking for may have moved, been renamed, or never existed. Let's get you back to the numbers that matter.",
        primaryLabel: "Back To Homepage",
        primaryHref: "/",
        secondaryLabel: "Contact Me",
        secondaryHref: "/#contact",
      },
      error: {
        code: "500",
        heading: { lead: "Something Went", accent: "Off Balance." },
        description:
          "An unexpected error occurred. Please try again — if it keeps happening, get in touch and I'll sort it out.",
        primaryLabel: "Try Again",
        primaryHref: "/",
        secondaryLabel: "Back To Homepage",
      },
    },
    seo: {
      keywords: [
        "accountant in Hisar",
        "accounting services Hisar",
        "GST return filing Hisar",
        "income tax return filing Hisar",
        "ITR filing Haryana",
        "TDS return filing",
        "bookkeeping services Haryana",
        "GST registration",
        "Tally bookkeeping",
        "MIS reporting",
        "tax planning and consultation",
        "bank reconciliation",
        "Farukh Khan accountant",
      ],
      ogImage: null,
      businessType: "AccountingService",
      locality: "Hisar",
      region: "Haryana",
      country: "IN",
      phone: "",
      sameAs: ["https://linkedin.com/in/farukhkhan"],
      areaServed: ["Hisar", "Haryana", "India"],
    },
    siteTitle: "Farukh Khan — Accountant in Hisar | GST, Income Tax, TDS & Bookkeeping",
    siteDescription:
      "Farukh Khan is an accountant in Hisar, Haryana, handling GST return filing, income tax (ITR) filing, TDS returns, bookkeeping and MIS reporting for businesses and individuals — accurate and on time.",
    logo: { src: "/images/logos/logo.svg", alt: "Farukh Khan", width: 169, height: 42 },
    logoAlt: "Farukh Khan — home",
    nav: [
      { label: "About", href: "/about" },
      { label: "Expertise", href: "/#expertise" },
      { label: "Experience", href: "/#experience" },
      { label: "Free tools", href: "/tools" },
      { label: "Insights", href: "/#insights" },
      { label: "Contact Us", href: "/#contact" },
    ],
    cvLabel: "Download CV",
    footerWordmark: { src: "/images/logos/wordmark.svg", alt: "Farukh Khan", width: 1382, height: 338 },
    cvHref: "#",
    copyright: "© 2026 · farukhkhan.com",
    ctaBand: {
      ringLeft: decor("/images/home/band-ring-left.svg", 328, 329),
      ringRight: decor("/images/home/band-ring-right.svg", 351, 351),
      heading: { lead: "Let’s Build Financial", accent: "Clarity Together." },
      description:
        "Whether you need expert accounting support, tax guidance, or professional collaboration, I'm here to help.",
      primary: { label: "Book a Call", href: "#contact" },
      secondary: { label: "WhatsApp", href: "https://wa.me/" },
      secondaryIcon: { src: "/images/icons/whatsapp.svg", alt: "WhatsApp", width: 26, height: 27 },
    },
  },
};
