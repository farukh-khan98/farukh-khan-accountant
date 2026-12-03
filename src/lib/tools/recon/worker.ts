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
    self.postMessage({ type: "progress", percent: 5, stage: "Normalising rows..." } satisfies ReconWorkerResponse);

    const booksMapped = mapRowsToReconInvoices(msg.booksRows, msg.booksMapping, "books");
    const portalMapped =
      msg.portalMode === "json"
        ? { invoices: msg.portalPreParsed ?? [], b2cIgnored: 0 }
        : mapRowsToReconInvoices(msg.portalRows ?? [], msg.portalMapping!, "2b");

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
      message: err instanceof Error ? err.message : "Reconciliation failed in worker.",
    } satisfies ReconWorkerResponse);
  }
});
