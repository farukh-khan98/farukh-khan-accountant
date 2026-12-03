"use client";

import dynamic from "next/dynamic";
import type { ExcelToolMode } from "./excel-toolkit/ExcelToolClient";

function ToolSkeleton() {
  return (
    <div className="min-h-[320px] animate-pulse rounded-3xl border border-[#e6e6e6] bg-white p-7">
      <div className="h-6 w-48 rounded-lg bg-canvas" />
      <div className="mt-4 h-32 w-full rounded-2xl bg-canvas" />
    </div>
  );
}

const DynamicRecon = dynamic(() => import("./gstr-2b-reconciliation/Gstr2bReconTool"), {
  ssr: false,
  loading: () => <ToolSkeleton />,
});

const DynamicTally = dynamic(() => import("./excel-to-tally/ExcelToTallyTool"), {
  ssr: false,
  loading: () => <ToolSkeleton />,
});

const DynamicBank = dynamic(() => import("./bank-statement-cleaner/BankCleanerTool"), {
  ssr: false,
  loading: () => <ToolSkeleton />,
});

const DynamicExcelTool = dynamic(() => import("./excel-toolkit/ExcelToolClient"), {
  ssr: false,
  loading: () => <ToolSkeleton />,
});

export function LazyReconTool() {
  return <DynamicRecon />;
}

export function LazyTallyTool() {
  return <DynamicTally />;
}

export function LazyBankTool() {
  return <DynamicBank />;
}

export function LazyExcelTool({ mode }: { mode: ExcelToolMode }) {
  return <DynamicExcelTool mode={mode} />;
}
