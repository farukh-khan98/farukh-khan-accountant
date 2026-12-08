import type { ReactNode } from "react";
import type { ToolIconKey } from "@/types/tools";
import ToolIcon from "../ToolIcon";

/** One drawing per tool (24px grid, 1.7 stroke), so no two cards on the hub look the same. */
const PATHS: Record<string, ReactNode> = {
  // percentage on a calculator-style tile
  "gst-calculator": <path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM15.500 8.500l-7 7M9 9.500a.9.9 0 1 0 0-.1M15 15.500a.9.9 0 1 0 0-.1" />,
  // clock with a warning: late fee and interest
  "gst-tds-interest-late-fee-calculator": <path d="M12 21a9 9 0 1 1 9-9M12 7v5l3 2M18.500 15v3.500M18.500 21.500h.01" />,
  // shield with a tick: validation
  "gstin-pan-validator": <path d="M12 3 5 6v5.500c0 4.300 3 7.800 7 9.500 4-1.700 7-5.200 7-9.500V6l-7-3ZM8.800 12.200l2.200 2.200 4.200-4.400" />,
  "compliance-calendar": <path d="M4 6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6ZM4 10h16M8 3v4M16 3v4M8.500 15l2 2 4-4" />,
  // scissors: tax cut at source
  "tds-calculator": <path d="M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.100 15.900M14.500 14.500 20 20M8.100 8.100 12 12" />,
  // magnifier over a percent: rate finder
  "tds-rate-finder": <path d="M10.500 18a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15ZM21 21l-5.200-5.200M13 8l-5 5M8.300 8.300h.01M12.700 12.700h.01" />,
  // bank-note style rupee: income tax
  "income-tax-calculator": <path d="M7 5h10M7 9h10M7 13h3.500c5 0 5-8 0-8M7 13l8 7" />,
  // rising line: capital gains
  "capital-gains-calculator": <path d="M3 3v18h18M7 15l4-4 3 3 6-7M15.500 7H20v4.500" />,
  // falling line: depreciation
  "depreciation-calculator": <path d="M3 3v18h18M7 8l4 4 3-3 6 7M15.500 16H20v-4.500" />,
  // two-way arrows: reconciliation
  "gstr-2b-reconciliation": <path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7" />,
  // file with code brackets: XML
  "excel-to-tally": <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5ZM14 3v5h5M10 12.500 8 14.500l2 2M14 12.500l2 2-2 2" />,
  // bank building
  "bank-statement-cleaner": <path d="M3 9l9-5 9 5H3ZM5 9v9M9.500 9v9M14.500 9v9M19 9v9M3 21h18" />,
  // spreadsheet grid
  "excel-toolkit": <path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM3 10h18M3 15h18M9 4v16" />,
  // coins: loan instalments
  "emi-calculator": <path d="M9 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM15.500 9.700A6 6 0 1 1 9.700 15.500M7.500 6H9v4" />,
  // piggy bank: SIP and FD
  "sip-fd-calculator": <path d="M19 10c1 .5 2 1.500 2 3v2h-2c-.5 1-1.200 1.800-2 2.300V20h-3v-1.500h-3V20H8v-2.700C6.200 16.100 5 14.200 5 12c0-3.300 3.100-6 7-6h3l3-2v4c.4.600.8 1.300 1 2ZM9 10.500h.01M5 12c-1.500 0-2-1-2-2" />,
  // house with a person: HRA and salary
  "hra-salary-calculator": <path d="M3 11l9-8 9 8M5 9.500V21h14V9.500M12 13.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8.500 18c.5-1.700 1.900-2.500 3.500-2.500s3 .8 3.500 2.500" />,
  // receipt: invoice
  "invoice-generator": <path d="M6 3h12v18l-2-1.500L14 21l-2-1.500L10 21l-2-1.500L6 21V3ZM9 8h6M9 12h6M9 16h3" />,
  // letter A with lines: words
  "amount-in-words": <path d="M3 18 7.500 6 12 18M4.600 14h5.800M15 8h6M15 12h6M15 16h4" />,
};

export default function HubToolIcon({ slug, fallback }: { slug: string; fallback: ToolIconKey }) {
  const path = PATHS[slug];
  if (!path) return <ToolIcon icon={fallback} />;
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {path}
    </svg>
  );
}
