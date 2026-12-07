import type { PortableTextBlock } from "next-sanity";
import type { InsightsPageData, PostDetail } from "@/types/insights";

/**
 * Default Insights content (mirrors the Figma copy). Used as the fallback when Sanity has no articles yet, and as the
 * seed source for `npm run seed:insights`. The articles are short starter pieces written in general terms: the owner
 * should review them and replace them with his own writing in Sanity.
 */
const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });
const img = (src: string, alt: string, width = 1200, height = 1105) => ({ src, alt, width, height });

export const insightsData: InsightsPageData = {
  seo: {
    title: "Insights: Practical GST, TDS, Income Tax & Bookkeeping Articles | Farukh Khan",
    description:
      "Short, practical articles on GST, TDS, income tax and bookkeeping for Indian business owners, written by Farukh Khan, an accountant in Hisar, Haryana.",
  },
  hero: {
    texture: decor("/images/insights/hero-bg.jpg", 1536, 1024),
    heading: { lead: "Knowledge That Makes", accent: "Finance Easier." },
    description:
      "Explore practical insights, expert perspectives, and useful financial updates to help you stay informed, manage your finances, and make smarter business decisions.",
    cta: { label: "Explore Latest Insights", href: "#articles" },
  },
  list: {
    readMoreLabel: "Read More",
    pageSize: 6,
    emptyText: "New articles are on the way. Please check back soon.",
    searchLabel: "Search articles",
    searchPlaceholder: "Search here...",
    allLabel: "All",
    noResultsText: "No articles match your search. Try a different word or choose another topic.",
    loadMoreLabel: "Load More",
    filterLabel: "Filter",
  },
  detail: {
    tocLabel: "Table of contents",
    introLabel: "Introduction",
    shareLabel: "Share this content",
    copyLabel: "Copy link",
    copiedLabel: "Link copied",
    minutesLabel: "Min",
    shareOnLabel: "Share on",
    relatedHeading: { lead: "Related", accent: "Insights" },
    relatedDescription: "Short, practical articles on tax and bookkeeping.",
    newsletter: {
      title: "Subscribe Our Newsletter",
      placeholder: "Enter your email address",
      button: "Subscribe",
      sendingLabel: "Sending",
      successMessage: "Thank you! You are subscribed.",
      invalidMessage: "Please enter a valid email address.",
      errorMessage: "Something went wrong. Please try again.",
    },
  },
};

/* ---- tiny helpers that build Portable Text, so the articles below stay readable ---- */
let k = 0;
const key = () => `k${++k}`;
const span = (text: string, marks: string[] = []) => ({ _type: "span", _key: key(), text, marks });
const block = (style: string, text: string, extra: Record<string, unknown> = {}): PortableTextBlock =>
  ({ _type: "block", _key: key(), style, markDefs: [], children: [span(text)], ...extra }) as PortableTextBlock;
const p = (text: string) => block("normal", text);
const h = (text: string) => block("h2", text);
const hPlain = (text: string) => block("h2plain", text);
const h3 = (text: string) => block("h3", text);
/** A paragraph that starts with a bold lead-in ("Matched Entries: ...") */
const pl = (lead: string, text: string): PortableTextBlock =>
  ({ _type: "block", _key: key(), style: "normal", markDefs: [], children: [span(lead, ["strong"]), span(` ${text}`)] }) as PortableTextBlock;
const table = (leftHeading: string, rightHeading: string, rows: Array<[string, string]>): PortableTextBlock =>
  ({ _type: "comparisonTable", _key: key(), leftHeading, rightHeading, rows: rows.map(([left, right]) => ({ _key: key(), left, right })) }) as unknown as PortableTextBlock;
const li = (text: string, listItem: "bullet" | "number" = "bullet") => block("normal", text, { listItem, level: 1 });
const image = (src: string, alt: string, width: number, height: number): PortableTextBlock =>
  ({ _type: "mediaImage", _key: key(), src, alt, width, height }) as unknown as PortableTextBlock;

export const defaultPosts: PostDetail[] = [
  {
    title: "GSTR-2B Vs Books: A 15-Minute Monthly ITC Check",
    slug: "gstr-2b-vs-books-15-minute-monthly-itc-check",
    category: "GST",
    excerpt: "A simple monthly routine to compare GSTR-2B with your purchase books so you claim the right input tax credit, and nothing more.",
    image: img("/images/home/blog-1.png", "ITC check checklist on a desk", 314, 289),
    publishedAt: "2026-11-24",
    readTime: 5,
    body: [
      p("Keeping your Input Tax Credit (ITC) records accurate is an important part of GST compliance. However, differences between your GSTR-2B statement and purchase records can make reconciliation confusing."),
      p("A simple monthly reconciliation routine can help identify missing invoices, mismatched entries, and potential ITC differences before filing your GST returns."),
      p("In this guide, we'll explore a practical 15-minute process to compare GSTR-2B with your Books of Accounts."),
      h("What is GSTR-2B?"),
      image("/images/home/blog-1.png", "Checklist and laptop used for an ITC check", 314, 289),
      p("GSTR-2B is an auto-drafted Input Tax Credit statement available on the GST portal. It provides details of inward supplies based on information furnished by suppliers and other applicable sources."),
      p("It helps businesses understand the ITC reflected in their GST records and compare it with their purchase data."),
      h3("Why it matters:"),
      li("Helps review available ITC information."),
      li("Identifies invoices reported by suppliers."),
      li("Supports monthly purchase reconciliation."),
      li("Helps identify potential ITC differences."),
      h("What Are Books of Accounts?"),
      p("Books of Accounts are your internal financial records containing business transactions, including purchases, expenses, invoices, and payments."),
      p("Your purchase register is particularly important for GST reconciliation because it contains the purchase details recorded by your business."),
      h3("Typically, it includes:"),
      li("Supplier names and GSTINs."),
      li("Invoice numbers and dates."),
      li("Taxable values."),
      li("CGST, SGST, and IGST amounts."),
      li("Purchase and expense entries."),
      h("GSTR-2B Vs Books: What's the Difference?"),
      p("Both records serve different purposes and should be reviewed together."),
      table("GSTR-2B", "Books of Accounts", [
        ["Generated on the GST portal", "Maintained internally"],
        ["Based on reported supplier information", "Based on recorded purchase transactions"],
        ["Shows ITC-related invoice details", "Shows recorded purchase details"],
        ["Supports ITC review", "Supports financial accounting"],
      ]),
      p("The objective is to ensure that the relevant purchase records are properly reconciled with the information available in GSTR-2B."),
      h("Your 15-Minute Monthly ITC Check"),
      p("Follow these four simple steps to make monthly reconciliation more organized."),
      h3("Step 1: Download GSTR-2B (3 Minutes)"),
      p("Log in to the GST portal and download the relevant month's GSTR-2B statement."),
      p("Keep your purchase register for the same period ready."),
      h3("Step 2: Match Invoice Details (5 Minutes)"),
      p("Compare the following details between both records:"),
      li("Supplier GSTIN"),
      li("Invoice Number"),
      li("Invoice Date"),
      li("Taxable Value"),
      li("IGST, CGST, and SGST amounts"),
      p("Use Excel or accounting software to identify matching and mismatched entries."),
      h3("Step 3: Identify Differences (4 Minutes)"),
      p("Separate transactions into three categories:"),
      pl("Matched Entries:", "Invoices appearing correctly in both records."),
      pl("Missing Entries:", "Purchases recorded in your books but not appearing in GSTR-2B, or relevant entries requiring further review."),
      pl("Mismatched Entries:", "Differences in invoice numbers, dates, taxable values, or tax amounts."),
      h3("Step 4: Review & Document (3 Minutes)"),
      p("Prepare a reconciliation summary and follow up on differences with the relevant suppliers wherever required."),
      p("Review ITC eligibility separately under applicable GST provisions before claiming any credit."),
      h("Common ITC Reconciliation Mistakes"),
      p("Even small differences can create confusion during GST reconciliation."),
      p("Watch out for these common mistakes:"),
      h3("1. Ignoring Missing Invoices"),
      p("Not following up on invoices that are recorded in your books but are not reflected in GSTR-2B."),
      h3("2. Incorrect Invoice Numbers"),
      p("Differences in invoice numbers can prevent accurate matching."),
      h3("3. Duplicate Entries"),
      p("Recording the same purchase invoice more than once can affect reconciliation."),
      h3("4. Not Reviewing Credit Notes"),
      p("Ignoring credit notes and amendments can lead to incorrect ITC calculations."),
      h3("5. Claiming ITC Without Eligibility Checks"),
      p("An invoice appearing in GSTR-2B does not automatically establish that ITC is eligible. Applicable GST conditions must also be reviewed."),
      h("Monthly ITC Reconciliation Checklist"),
      p("Before completing your monthly review, make sure you've covered these points:"),
      li("Downloaded the correct month's GSTR-2B."),
      li("Updated the purchase register."),
      li("Matched supplier GSTINs and invoice numbers."),
      li("Compared taxable values and tax amounts."),
      li("Identified missing and mismatched invoices."),
      li("Reviewed credit notes and amendments."),
      li("Checked ITC eligibility."),
      li("Documented pending differences and follow-ups."),
      hPlain("Conclusion"),
      p("GST reconciliation doesn't have to become a complicated monthly task."),
      p("With organized purchase records, regular invoice matching, and a simple review process, businesses can improve ITC accuracy and stay better prepared for GST compliance."),
      pl("Remember:", "Consistency in reconciliation is more valuable than waiting until the last moment to identify differences."),
    ],
  },
];
