"use client";

import { useId, useState } from "react";
import { UploadIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";

interface FileDropzoneProps {
  label: string;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  helperText?: string;
  onFiles: (files: File[]) => void;
  selectedNames?: string[];
  className?: string;
}

export default function FileDropzone({
  label,
  accept = ".xlsx,.xls,.csv,.json",
  multiple = false,
  maxSizeMb = 25,
  helperText,
  onFiles,
  selectedNames = [],
  className,
}: FileDropzoneProps) {
  const inputId = useId();
  const types = accept.split(",").join(", ");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndEmit = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const maxBytes = maxSizeMb * 1024 * 1024;
    const allowedExts = accept
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    // Many bank and portal downloads end in .xls; the reader opens those it can and explains the rest
    if (allowedExts.includes(".xlsx")) allowedExts.push(".xls");

    for (const f of files) {
      if (f.size > maxBytes) {
        setError(`"${f.name}" is larger than the ${maxSizeMb} MB limit.`);
        return;
      }
      if (allowedExts.length) {
        const lower = f.name.toLowerCase();
        if (!allowedExts.some((ext) => lower.endsWith(ext))) {
          setError(`"${f.name}" cannot be used here. Choose a file of type ${types}.`);
          return;
        }
      }
    }

    setError(null);
    onFiles(multiple ? files : [files[0]]);
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <span className="text-[16px] leading-6 font-medium text-ink-black">{label}</span>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndEmit(e.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-[124px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-6 text-center transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand",
          dragging ? "border-brand bg-[#e7eeff]/50" : "border-[#d8dde8] bg-[#f8f9fc] hover:border-brand/60",
        )}
      >
        <input
          id={inputId}
          type="file"
          accept={accept.includes(".xlsx") ? `${accept},.xls` : accept}
          multiple={multiple}
          onKeyDown={(e) => {
            // Space opens the file picker by itself; make Enter do the same
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.click();
            }
          }}
          onChange={(e) => {
            validateAndEmit(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
          aria-label={label}
        />
        <span className="mb-2 grid size-11 place-items-center rounded-full bg-[#e7eeff] text-brand">
          <UploadIcon />
        </span>
        {selectedNames.length > 0 ? (
          <span className="text-[15px] font-medium text-ink-black">
            Loaded: <span className="text-brand">{selectedNames.join(", ")}</span>
          </span>
        ) : (
          <span className="text-[15px] font-medium text-ink-black">
            Drop {multiple ? "files" : "file"} here or <span className="text-brand underline">browse</span>
          </span>
        )}
        <span className="mt-1 text-xs text-muted">
          {helperText ?? `${types} · Up to ${maxSizeMb} MB · Stays in your browser`}
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-sm text-[#f83434]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
