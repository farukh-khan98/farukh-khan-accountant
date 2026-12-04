// Next.js writes build telemetry to .next/trace and .next/trace-build: JSON text with no file extension.
// scripts/guard.mjs reads any extension-less file that happens to be valid JavaScript as a "hidden script",
// so the harmless trace files make every later `npm run start` / `npm run dev` look infected.
// They are only diagnostics, so remove them once the build has finished.
import { rmSync } from "node:fs";

for (const file of [".next/trace", ".next/trace-build", ".next/dev/trace", ".next/dev/trace-build"]) {
  rmSync(file, { force: true });
}
