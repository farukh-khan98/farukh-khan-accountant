// Dependencies must come from the npm registry, be locked, and carry integrity hashes.
import { existsSync, readFileSync } from "node:fs";

const problems = [];
if (!existsSync("package-lock.json")) {
  console.error("dependency-hygiene: package-lock.json is missing");
  process.exit(1);
}
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));

const BAD_SPEC = /^(git\+|git:|github:|gitlab:|bitbucket:|https?:|file:|link:|ssh:)/i;
for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
  for (const [name, spec] of Object.entries(pkg[field] || {})) {
    if (BAD_SPEC.test(String(spec))) problems.push(`${field}.${name} uses a non-registry source: ${spec}`);
    if (String(spec) === "*" || String(spec) === "latest") problems.push(`${field}.${name} is unpinned ("${spec}")`);
  }
}
for (const [path, info] of Object.entries(lock.packages || {})) {
  if (!path || info.link) continue;
  if (!info.resolved) continue;
  if (!info.resolved.startsWith("https://registry.npmjs.org/")) problems.push(`${path} resolves outside the npm registry: ${info.resolved}`);
  if (!info.integrity) problems.push(`${path} has no integrity hash in the lockfile`);
}
if (lock.lockfileVersion < 3) problems.push(`lockfileVersion ${lock.lockfileVersion} is old; regenerate with a current npm`);

if (problems.length) {
  console.error("dependency-hygiene: FAILED");
  for (const p of problems) console.error("  ✗ " + p);
  process.exit(1);
}
console.log(`dependency-hygiene: ${Object.keys(lock.packages || {}).length} locked package(s) clean ✓`);
