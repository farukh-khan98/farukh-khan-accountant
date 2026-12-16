/**
 * Writes one `servicePage` document per built-in service to a JSON file you can import:
 *
 *   node scripts/seed-services.ts <outDir>
 *   npx sanity documents create <outDir>/<slug>.json --replace   (run once per file)
 *
 * Images are left empty on purpose: the site keeps the built-in picture until you upload one in Studio.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { servicePages } from "../src/data/services.ts";

const out = process.argv[2];
if (!out) {
  console.error("Usage: node scripts/seed-services.ts <outDir>");
  process.exit(1);
}
mkdirSync(out, { recursive: true });

let key = 0;
function withKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" ? { _key: `k${++key}`, ...(withKeys(x) as object) } : x));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)]));
  return v;
}

servicePages.forEach((s, i) => {
  const { number, hero, ...rest } = s;
  const heroRest = { ...hero, image: undefined };
  const doc = withKeys({ _id: `servicePage-${s.slug}`, _type: "servicePage", order: i + 1, ...rest, hero: heroRest });
  void number;
  writeFileSync(`${out}/${s.slug}.json`, JSON.stringify(doc, null, 2));
});
console.log(`wrote ${servicePages.length} documents to ${out}`);
