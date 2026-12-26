import type { CellScalar } from "../excel";
import { reconcileInvoices } from "./match";
import { mapRowsToReconInvoices } from "./normalise";
import type { ReconColumnMapping, ReconInvoiceRow, ReconToleranceOptions } from "./types";

export type ReconWorkerRequest = {
  type: "reconcile";
  booksRows: CellScalar[][];
  booksMapping: ReconColumnMapping;
  portalMode: "table" | "json";
  portalRows?: CellScalar[][];
  portalMapping?: ReconColumnMapping;
  /** invoices already read: the whole JSON file, or the credit and debit notes sheet of an Excel file */
  portalPreParsed?: ReconInvoiceRow[];
  options: ReconToleranceOptions;
};

export type ReconWorkerResponse =
  | { type: "progress"; percent: number; stage: string }
  | { type: "result"; result: ReturnType<typeof reconcileInvoices> }
  | { type: "error"; message: string };

self.addEventListener("message", (event: MessageEvent<ReconWorkerRequest>) => {
  const msg = event.data;
  if (!msg || msg.type !== "reconcile") return;

  try {
    self.postMessage({ type: "progress", percent: 5, stage: "Reading rows..." } satisfies ReconWorkerResponse);

    const booksMapped = mapRowsToReconInvoices(msg.booksRows, msg.booksMapping, "books");
    const portalMapped =
      msg.portalMode === "json"
        ? { invoices: msg.portalPreParsed ?? [], b2cIgnored: 0 }
        : mapRowsToReconInvoices(msg.portalRows ?? [], msg.portalMapping!, "2b");

    if (msg.portalMode === "table") portalMapped.invoices.push(...(msg.portalPreParsed ?? []));

    const unread = !booksMapped.invoices.length ? "purchase register" : !portalMapped.invoices.length ? "GSTR-2B file" : null;
    if (unread) throw new Error(`No invoices with a supplier GSTIN were found in your ${unread}. Check the Supplier GSTIN and Invoice Number columns chosen above.`);

    const result = reconcileInvoices({
      books: booksMapped.invoices,
      portal: portalMapped.invoices,
      b2cIgnoredBooks: booksMapped.b2cIgnored,
      b2cIgnoredPortal: portalMapped.b2cIgnored,
      options: msg.options,
      onProgress: (percent, stage) => {
        self.postMessage({ type: "progress", percent, stage } satisfies ReconWorkerResponse);
      },
    });

    self.postMessage({ type: "result", result } satisfies ReconWorkerResponse);
  } catch (err) {
    self.postMessage({
      type: "error",
      message: err instanceof Error ? err.message : "The files could not be matched. Please try again.",
    } satisfies ReconWorkerResponse);
  }
});
