"use client";

import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/components/common/helper";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  align?: "left" | "right";
  sortValue?: (row: T) => string | number;
  render: (row: T, index: number) => ReactNode;
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  pageSize?: number;
  emptyText?: string;
  className?: string;
}

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  pageSize = 100,
  emptyText = "No rows to display.",
  className,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    const getVal = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  }, [rows, columns, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visible = sorted.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(0);
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-[#e6e6e6] bg-white px-4 py-8 text-center text-sm text-muted">
        {emptyText}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        tabIndex={0}
        aria-label="Scrollable data table"
        className="max-h-[540px] overflow-auto rounded-2xl border border-[#e6e6e6] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#f8f9fc] text-xs font-semibold tracking-wide text-muted uppercase">
            <tr className="border-b border-[#e6e6e6]">
              {columns.map((col) => (
                <th key={col.key} className={cn("px-4 py-3 whitespace-nowrap", col.align === "right" && "text-right")}>
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-brand"
                    >
                      <span>{col.label}</span>
                      {sortKey === col.key ? <span aria-hidden>{sortDir === "asc" ? "↑" : "↓"}</span> : null}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eceef2]">
            {visible.map((row, idx) => (
              <tr key={rowKey(row, safePage * pageSize + idx)} className="hover:bg-[#f5f7ff]/60">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-4 py-2.5 text-[14px] text-ink-black",
                      col.align === "right" && "text-right tabular-nums",
                    )}
                  >
                    {col.render(row, safePage * pageSize + idx)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span>
            Showing {safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, sorted.length)} of{" "}
            {sorted.length.toLocaleString("en-IN")} rows
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="min-h-[38px] rounded-full border border-[#e6e6e6] bg-white px-3.5 text-ink-black hover:border-brand disabled:opacity-40"
            >
              Prev
            </button>
            <span>
              Page {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="min-h-[38px] rounded-full border border-[#e6e6e6] bg-white px-3.5 text-ink-black hover:border-brand disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
