"use client";

import { useState } from "react";
import { DownloadIcon } from "@/components/common/Icons";
import { downloadXlsx, type SheetExport } from "@/lib/tools/spreadsheetIo";

interface DownloadButtonProps {
  label: string;
  /** Makes and saves the file. */
  onDownload: () => void | Promise<void>;
  disabled?: boolean;
  outline?: boolean;
}

/** Saves a file, shows when it is being made, and says so when that does not work. */
export function DownloadButton({ label, onDownload, disabled, outline }: DownloadButtonProps) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  const download = async () => {
    setState("busy");
    try {
      await onDownload();
      setState("idle");
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="print-hide flex flex-col gap-2">
      <button
        type="button"
        onClick={download}
        disabled={disabled || state === "busy"}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-brand px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 ${
          outline ? "bg-white text-brand hover:bg-[#e7eeff]" : "bg-brand text-white"
        }`}
      >
        <DownloadIcon />
        <span>{state === "busy" ? "Preparing file…" : label}</span>
      </button>
      {state === "failed" ? (
        <p role="alert" className="text-sm text-[#b91c1c]">
          The file could not be made. Check your connection and try again.
        </p>
      ) : null}
    </div>
  );
}

/** Saves a tool's full table as an Excel file. */
export default function DownloadExcelButton({ sheets, fileName, disabled }: { sheets: () => SheetExport[]; fileName: string; disabled?: boolean }) {
  return <DownloadButton label="Download as Excel" onDownload={() => downloadXlsx(sheets(), fileName)} disabled={disabled} />;
}
