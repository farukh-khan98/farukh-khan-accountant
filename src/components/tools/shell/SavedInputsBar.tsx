"use client";

import { useState } from "react";

interface SavedInputsBarProps {
  /** Return a message to show in place of "Saved locally", for example when there is nothing to save. */
  onSave: () => string | void;
  onClear: () => void;
  hasSaved?: boolean;
  saveLabel?: string;
}

export default function SavedInputsBar({
  onSave,
  onClear,
  hasSaved = false,
  saveLabel = "Save my inputs",
}: SavedInputsBarProps) {
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="print-hide flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f8f9fc] px-4 py-2.5 text-xs text-muted">
      <span>Your inputs never leave your browser.</span>
      <div className="flex flex-wrap items-center gap-3">
        {status ? (
          <span aria-live="polite" className="font-medium text-[#00703d]">
            {status}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setStatus(onSave() || "Saved locally");
            setTimeout(() => setStatus(null), 3000);
          }}
          className="font-medium text-brand-sky-text underline hover:text-brand"
        >
          {saveLabel}
        </button>
        {hasSaved ? (
          <button
            type="button"
            onClick={() => {
              onClear();
              setStatus("Cleared saved data");
              setTimeout(() => setStatus(null), 2000);
            }}
            className="font-medium text-muted underline hover:text-[#f83434]"
          >
            Clear saved data
          </button>
        ) : null}
      </div>
    </div>
  );
}
