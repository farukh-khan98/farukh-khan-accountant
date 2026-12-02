// No lifecycle script may download or run arbitrary code. Only the approved guard hooks are allowed,
// and only allow-listed dependencies may carry install scripts.
import { readFileSync } from "node:fs";

const problems = [];
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const APPROVED = /^node scripts\/guard\.mjs( \.)?$/;
const scripts = pkg.scripts || {};
const isHook = (name) => {
  if (["install", "prepare", "prepublish", "prepublishOnly", "prepack", "postpack"].includes(name)) return true;
  const m = name.match(/^(pre|post)(.+)$/);
  return Boolean(m && (scripts[m[2]] !== undefined || ["install", "publish", "pack", "version"].includes(m[2])));
};
for (const [name, cmd] of Object.entries(scripts)) {
  if (!isHook(name)) continue;
  if (!APPROVED.test(String(cmd).trim())) problems.push(`script "${name}" runs "${cmd}" — only "node scripts/guard.mjs" is allowed in lifecycle hooks`);
}

const allowed = new Set(
  readFileSync(".github/allowed-install-scripts.txt", "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#")),
);
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
for (const [path, info] of Object.entries(lock.packages || {})) {
  if (!path || !info.hasInstallScript) continue; // "" is this project itself (guard hook, checked above)
  const name = path.replace(/^.*node_modules\//, "");
  if (!allowed.has(name)) problems.push(`dependency ${name}@${info.version} has an install script and is not in .github/allowed-install-scripts.txt`);
}

if (problems.length) {
  console.error("install-scripts: FAILED");
  for (const p of problems) console.error("  ✗ " + p);
  process.exit(1);
}
console.log("install-scripts: only approved lifecycle scripts ✓");
