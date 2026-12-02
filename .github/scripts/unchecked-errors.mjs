// Errors must be handled or logged, never swallowed: no empty catch blocks, no `.catch(() => {})`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["src", "scripts", ".github/scripts", "sanity.config.ts", "sanity.cli.ts", "next.config.ts"];
const SKIP = new Set(["node_modules", ".next", "guard.mjs", "unchecked-errors.mjs"]);
const problems = [];

function walk(p) {
  const st = statSync(p, { throwIfNoEntry: false });
  if (!st) return;
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) if (!SKIP.has(e)) walk(join(p, e));
    return;
  }
  if (!/\.(m?[jt]sx?|cjs)$/.test(p)) return;
  const text = readFileSync(p, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (/catch\s*(\(\s*\w*\s*\))?\s*\{\s*\}/.test(line)) problems.push(`${p}:${i + 1} empty catch block`);
    if (/\.catch\(\s*(\(\s*\w*\s*\)|\w+)?\s*=>\s*(\{\s*\}|undefined|null|void 0)\s*\)/.test(line)) problems.push(`${p}:${i + 1} promise rejection swallowed with an empty .catch()`);
  });
  // multi-line empty catch:  catch (e) {\n }
  for (const m of text.matchAll(/catch\s*(?:\(\s*\w*\s*\))?\s*\{\s*(?:\/\/[^\n]*\n\s*)*\}/g)) {
    if (!/\S/.test(m[0].replace(/catch\s*(\([^)]*\))?\s*\{|\}|\/\/[^\n]*/g, ""))) {
      const line = text.slice(0, m.index).split("\n").length;
      problems.push(`${p}:${line} catch block with no handling`);
    }
  }
}
ROOTS.forEach(walk);

if (problems.length) {
  console.error("unchecked-errors: FAILED");
  for (const p of [...new Set(problems)]) console.error("  ✗ " + p);
  process.exit(1);
}
console.log("unchecked-errors: no swallowed errors ✓");
