export function createReconWorker(): Worker {
  return new Worker(new URL("./worker.ts", import.meta.url));
}
