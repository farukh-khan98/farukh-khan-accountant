// Checks every GitHub Actions workflow for risky patterns. Read-only; fails (exit 1) on any finding.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = ".github/workflows";
const problems = [];
const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
if (!files.length) problems.push("no workflows found");

for (const f of files) {
  const text = readFileSync(join(dir, f), "utf8");
  const where = (msg) => problems.push(`${f}: ${msg}`);

  if (!/^permissions:/m.test(text)) where("missing a top-level `permissions:` block (default token is too broad)");
  if (/pull_request_target/.test(text)) where("uses pull_request_target (runs untrusted code with secrets)");
  if (/\b(curl|wget)\b[^\n]*\|\s*(ba|z)?sh\b/.test(text)) where("pipes a download into a shell");
  if (/base64\s+(-d|--decode)|\beval\b/.test(text)) where("decodes or evals text at runtime");

  // Untrusted event text must never be pasted into a script.
  for (const line of text.split("\n")) {
    if (/\$\{\{\s*github\.(head_ref|event\.(pull_request\.(title|body|head\.ref)|head_commit\.message|issue\.(title|body)|comment\.body))/.test(line))
      where(`untrusted event text used in a workflow line: ${line.trim().slice(0, 90)}`);
  }

  // Actions must be pinned: official `actions/*` by version tag, everything else by full commit SHA.
  for (const m of text.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)) {
    const ref = m[1];
    if (ref.startsWith("./")) continue;
    const [name, version = ""] = ref.split("@");
    const isOfficial = name.startsWith("actions/");
    const isSha = /^[0-9a-f]{40}$/.test(version);
    const isTag = /^v\d+(\.\d+){0,2}$/.test(version);
    if (!(isSha || (isOfficial && isTag))) where(`action "${ref}" is not pinned (use a commit SHA; official actions/* may use a version tag)`);
  }

  // Every checkout must not leave the token in .git/config.
  const checkouts = text.split(/uses:\s*actions\/checkout@/).slice(1);
  for (const block of checkouts) {
    const step = block.split(/\n\s*-\s/)[0];
    if (!/persist-credentials:\s*false/.test(step)) where("actions/checkout without `persist-credentials: false`");
  }
}

if (problems.length) {
  console.error("workflow-hygiene: FAILED");
  for (const p of [...new Set(problems)]) console.error("  ✗ " + p);
  process.exit(1);
}
console.log(`workflow-hygiene: ${files.length} workflow(s) clean ✓`);
