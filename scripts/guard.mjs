#!/usr/bin/env node
// dev-guard — refuses to let `npm run dev/build/start/install` proceed when a project
// shows signs of the PolinRider / Contagious Interview malware or known-bad npm packages.
// Zero dependencies, read-only. Exit 0 = clean, exit 1 = blocked.
//
// Usage:  node guard.mjs [projectDir]      (defaults to the current directory)
// Version: 1.6.2 (2026-10-20) — fake-font injection closed by behaviour, not headers: every font, image,
//   SVG and .llf is compiled (never run) as Node would load it, and blocked if it is valid JavaScript;
//   plus payload/C2 scan of asset contents, header size-field checks, and configs that load an asset
//   as code are blocked
// (previous: 1.6.1 (2026-10-15)) — exact-self skip only; loop for longest line; in CI anything not scanned blocks

import {
  readdirSync,
  readFileSync,
  statSync,
  existsSync,
  readlinkSync,
  openSync,
  readSync,
  closeSync,
} from "node:fs";
import { join, relative, basename, extname, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
// Used ONLY to compile (never run) font/image contents — see runsAsJavaScript().
import { compileFunction } from "node:vm";

// The guard's own source contains the fingerprints it searches for, so a copy of the guard would block
// itself. Only a file whose content is IDENTICAL to this running guard is skipped (no list of older
// versions): anything added, removed or changed makes it an ordinary file that gets every check.
// Line endings are normalised first (Windows checkouts turn LF into CRLF); nothing else is.
const SELF = fileURLToPath(import.meta.url);
const sha256 = (txt) => createHash("sha256").update(txt.replace(/\r\n/g, "\n")).digest("hex");
const SELF_HASH = sha256(readFileSync(SELF, "utf8"));
const isGuardCopy = (txt) => txt.startsWith("#!/usr/bin/env node") && sha256(txt) === SELF_HASH;

// In CI the checkout holds only files git tracks, and the guard runs before any install or build, so
// build-output folders that exist there were committed and must be scanned (a payload can hide in a
// committed dist/ and be loaded from a config). On a laptop they are just local build output.
const IN_CI = !!(process.env.CI || process.env.GITHUB_ACTIONS);
// Third-party code (editor extensions, global npm packages; set by daily-packages-check.sh). Normal
// packages ship bundles that read files and build code, command files with no extension, native .node
// add-ons and package dev scripts, so the rules about how code is loaded only warn there (see flag()).
// Still blocking: fonts/images/SVG that compile as JavaScript, native code in disguise, malware
// markers, C2 addresses, known-bad packages, VS Code auto-run tasks and install scripts that download.
const THIRD_PARTY = process.env.DEV_GUARD_THIRD_PARTY === "1";

// Longest line without spreading into Math.max (a file with hundreds of thousands of lines would
// throw a RangeError and the file would go unscanned).
function longestLine(txt) {
  let max = 0;
  let start = 0;
  for (let i = txt.indexOf("\n"); i !== -1; i = txt.indexOf("\n", start)) {
    if (i - start > max) max = i - start;
    start = i + 1;
  }
  return Math.max(max, txt.length - start);
}

// Without an explicit dir, scan the nearest project (the folder npm itself would use).
// Outside any project there is nothing to guard, so exit quietly instead of scanning $HOME.
function findProjectRoot(start) {
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(join(dir, "package.json"))) return dir;
    if (dir === dirname(dir) || dir === homedir()) return null;
  }
}
const root = process.argv[2] || findProjectRoot(process.cwd());
if (!root) process.exit(0);
// A folder that doesn't exist must never be reported as "clean".
if (process.argv[2] && (!existsSync(root) || !statSync(root).isDirectory())) {
  console.error(`dev-guard: folder not found: ${root}`);
  process.exit(2);
}
const findings = [];
const block = (file, why) => findings.push(`${relative(root, file) || basename(file)}: ${why}`);
const warnings = [];
const warn = (file, why) => warnings.push(`${relative(root, file) || basename(file)}: ${why}`);
// Something the guard could not look at (read error, depth limit, symlink). On a laptop that is a warning;
// in CI it blocks, so nothing can pass a required check just because it was not scanned.
const notScanned = (file, why) => (IN_CI ? block : warn)(file, why);
// A rule about how code is loaded: blocks in our own projects, only warns in third-party code.
const flag = (file, why) => (THIRD_PARTY ? warn : block)(file, why);

// Never scanned: git internals and node_modules (checked separately for bad packages).
const ALWAYS_SKIP = new Set(["node_modules", ".git"]); // __MACOSX is scanned: it can be committed
// Build output and caches: skipped on a laptop, scanned in CI (see IN_CI).
const BUILD_DIRS = new Set([
  ".next",
  ".nuxt",
  ".svelte-kit",
  "dist",
  "build",
  "out",
  ".turbo",
  ".vercel",
  ".cache",
  "coverage",
]);
const MAX_DEPTH = 12;
// Configs, manifests and VS Code files are scanned in full up to 5 MB (a VS Code extension's
// package.json can reach 1 MB). Anything bigger is padding to dodge the checks, and is blocked.
const SMALL_FILE_MAX = 5 * 1024 * 1024;
// Source files and lockfiles are scanned in full up to this size; above it they are blocked.
const MAX_READ = 50 * 1024 * 1024;

const CONFIG_NAMES = [
  "postcss",
  "tailwind",
  "next",
  "vite",
  "vitest",
  "jest",
  "eslint",
  "babel",
  "webpack",
  "rollup",
  "nuxt",
  "svelte",
  "astro",
  "remix",
  "metro",
  "tsup",
  "prettier",
  "stylelint",
  "commitlint",
  "lint-staged",
  "playwright",
  "cypress",
  "gatsby",
  "craco",
  "expo",
  "capacitor",
  "drizzle",
  "knip",
  "mocha",
  "karma",
  "storybook",
  "vue",
  "angular",
  "ember",
  "esbuild",
  "parcel",
  "snowpack",
  "wmr",
  "rspack",
  "turbo",
  "sentry",
  "ecosystem",
  "nodemon",
].join("|");
const CONFIG_RE = new RegExp(
  `^(${CONFIG_NAMES})\\.config\\.(c|m)?(j|t)s$|^\\.(eslintrc|prettierrc|stylelintrc|lintstagedrc|commitlintrc|mocharc|huskyrc|babelrc)(\\.(c|m)?js|\\.json|\\.ya?ml)?$`
);
// Any genuine font/image signature is accepted regardless of extension: mislabelled assets
// (a JPEG saved as .png) are common and harmless. A payload has no valid signature at all.
const FONT_EXTS = new Set([".woff2", ".woff", ".ttf", ".otf", ".ttc", ".eot"]);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".avif"]);
// Everything checkAsset() inspects: fonts, images, SVG, and .llf (only ever a PolinRider payload).
const ASSET_EXTS = new Set([...FONT_EXTS, ...IMAGE_EXTS, ".svg", ".llf"]);
// Node may only load CODE. The fake-font loader's whole trick is handing Node something that is not
// a code file: require()/import() of a "font", `node fa-solid-900.woff2`, `node -r ./x.dat app.js`.
// So the rule is an allow-list of code extensions, not a list of bad ones: it also covers .dat, .bin,
// files with no extension, and names with trailing spaces ("x.woff2 ").
const CODE_EXTS = new Set([".js", ".cjs", ".mjs", ".ts", ".cts", ".mts", ".jsx", ".tsx"]);
const LOADABLE_EXTS = new Set([...CODE_EXTS, ".json", ".jsonc"]); // require() of JSON only parses it
// App source (bundled by Next/Vite/webpack) may also import styles and static assets as URLs.
const BUNDLER_ASSET_EXTS = new Set([
  ...FONT_EXTS,
  ...IMAGE_EXTS,
  ".svg",
  ".css",
  ".scss",
  ".sass",
  ".less",
  ".md",
  ".mdx",
  ".txt",
  ".graphql",
  ".gql",
]);
// Extension with spaces and invisible characters removed: "x.woff2 " and "x.woff2<zero-width
// space>" must not dodge the checks.
const cleanExt = (name) =>
  extname(name)
    .toLowerCase()
    .replace(/[^\w.]/g, "");
const extOf = (p) => cleanExt(p.replace(/[?#].*$/, ""));
const SPECIFIER_RE =
  /\b(?:require|import)\s*\(\s*([`'"])([^`'"\n]+)\1|\bfrom\s+([`'"])([^`'"\n]+)\3|^\s*import\s+([`'"])([^`'"\n]+)\5/gm;

// File types that are never code, whatever a specifier's dots look like.
const KNOWN_NON_CODE_EXTS = new Set([
  ...ASSET_EXTS,
  ".dict",
  ".dat",
  ".bin",
  ".txt",
  ".md",
  ".log",
  ".tmp",
  ".css",
  ".scss",
  ".sass",
  ".less",
]);

// A module specifier that would make Node (or a bundler) load something that is not code.
// "./app.controller" is code (Node adds .js/.ts), so a local path is judged by the file that is
// really there: an existing file must have a code extension; a missing one only fails on a type
// that is never code (fonts, images, .llf, .dat …).
function badSpecifier(spec, file, inSource) {
  const clean = spec.replace(/[?#].*$/, "");
  const allowed = (ext) => LOADABLE_EXTS.has(ext) || (inSource && BUNDLER_ASSET_EXTS.has(ext));
  if (/^(\.{1,2}[\\/]|[\\/])/.test(clean)) {
    let isFile = false;
    try {
      isFile = statSync(join(dirname(file), clean)).isFile();
    } catch {}
    const ext = extOf(clean);
    if (isFile) {
      if (!ext) return `loads "${spec.slice(0, 80)}", a file with no extension, as JavaScript`;
      if (!allowed(ext))
        return `loads "${spec.slice(0, 80)}" as a module, but it is not a code file`;
      return null;
    }
    if (KNOWN_NON_CODE_EXTS.has(ext) && !allowed(ext))
      return `loads "${spec.slice(0, 80)}" as a module, but it is not a code file`;
    return null;
  }
  // A package path ("pkg/fonts/x.woff2"): only types that are never code.
  const ext = extOf(clean);
  if (KNOWN_NON_CODE_EXTS.has(ext) && !allowed(ext))
    return `loads "${spec.slice(0, 80)}" as a module, but it is not a code file`;
  return null;
}

// `node <script>` / `node -r <module>` given a file that is not code. Arguments after the script
// belong to the script (data files are fine there) and are not checked.
const NODE_MODULE_FLAGS = new Set([
  "-r",
  "--require",
  "--import",
  "--loader",
  "--experimental-loader",
]);
function nodeRunsNonCode(command) {
  const problems = [];
  for (const segment of command.split(/&&|\|\||[;|\n]/)) {
    const tokens = segment.trim().split(/\s+/);
    const at = tokens.findIndex((t) => /^["']?node(@[\w.^~-]+)?(\.exe)?["']?$/i.test(t)); // npx node@22
    if (at === -1) continue;
    for (let i = at + 1; i < tokens.length; i++) {
      const tok = tokens[i].replace(/^["']|["']$/g, "");
      if (/^(-e|--eval|-p|--print)$/.test(tok)) break; // inline code: see INLINE_LOADS
      const [flag, value] = tok.split("=", 2);
      if (NODE_MODULE_FLAGS.has(flag)) {
        const mod = (value ?? (tokens[++i] || "")).replace(/^["']|["']$/g, "");
        if (extOf(mod) && !CODE_EXTS.has(extOf(mod))) problems.push(mod);
        continue;
      }
      if (tok.startsWith("-")) continue;
      if (extOf(tok) && !CODE_EXTS.has(extOf(tok))) problems.push(tok);
      break; // the script itself; anything after it is its own arguments
    }
  }
  return problems;
}
// `node -e "…"` whose inline code loads or evaluates something.
const INLINE_LOADS =
  /\bnode(\.exe)?["']?\s+[^&|;\n]*?(-e|--eval|-p|--print)\b[^\n]*?(readFileSync|readFile|require\s*\(|import\s*\(|\beval\b|Function|\bvm\b)/i;

// Reading a file and running its contents: the second-stage loader (font bytes -> code). A loader
// can hide the NAME of what it calls ("ev"+"al", a key decoded from the font), so besides the known
// calls this also counts the hiding itself: names built from string pieces, computed access on the
// global object, the constructor-of-constructor trick, eval workers, and require()/import() of a
// computed name.
const READS_FILE =
  /\b(readFileSync|readFile|createReadStream|readSync|openSync)\b|\bfs\/promises\b/; // no "(": { readFileSync: r }
const RUNS_TEXT = new RegExp(
  [
    // eval used as code (call, alias, (0, eval), [eval]), not the word in a comment
    /\beval\s*(?:[().\],;`]|$)|=\s*eval\b|[[(,]\s*eval\b/,
    /\bnew\s+Function\b|\bFunction\s*\(/,
    /\bvm\s*\.\s*\w+\s*\(|\brunIn(This|New)?Context\s*\(|\bcompileFunction\s*\(/,
    /\._compile\b|\["?_com|require\.extensions|Module\._extensions/,
    /data:(text|application)\/(java|ecma)script/,
    /\bWebAssembly\s*\.\s*(instantiate|compile|Module|Instance)\b|\bprocess\s*\.\s*dlopen\b/,
    /\[\s*[`'"][^`'"\n]*[`'"]\s*\+/, // obj["ev" + "al"]: a property name built from pieces
    /\b(globalThis|global|window|self)\s*\[/, // globalThis[name]
    /\.constructor\s*\.\s*constructor\b|\.constructor\s*\(/,
    /\bnew\s+Worker\s*\(|\beval\s*:\s*true\b/,
    /\bReflect\s*\.\s*(apply|construct)\b/,
  ]
    .map((r) => r.source)
    .join("|")
);
const DYNAMIC_LOAD = /\b(require|import)\s*\(\s*[^`'"\s)]/; // require(variable), import(variable)
const WRITES_FILE =
  /\b(writeFileSync|writeFile|createWriteStream|appendFileSync|copyFileSync)\s*\(/;
// Configs never read fonts, images or binary blobs; a literal path to one next to a file read is enough.
const NON_CODE_PATH =
  /[`'"][^`'"\n]*\.(woff2?|ttf|otf|ttc|eot|llf|png|jpe?g|gif|webp|ico|bmp|avif|svg|dict|dat|bin)\b[^`'"\n]*[`'"]/i;

// A specifier written with escapes ("./x.woff2" + "\\u200b") is the path Node sees after decoding.
const unescapeJs = (s) =>
  s.replace(/\\u\{([0-9a-f]+)\}|\\u([0-9a-f]{4})|\\x([0-9a-f]{2})/gi, (_, a, b, c) =>
    String.fromCodePoint(parseInt(a ?? b ?? c, 16))
  );

// All code-loading checks for one file's text. `inSource` = app code (bundler assets allowed).
function codeLoadProblems(txt, file, inSource) {
  const problems = [];
  for (const m of txt.matchAll(SPECIFIER_RE)) {
    const why = badSpecifier(unescapeJs(m[2] ?? m[4] ?? m[6]), file, inSource);
    if (why) problems.push(why);
  }
  // In code, a node command lives in a string literal (execSync("node x.woff2")); prose and
  // comments that merely mention "node" are not commands.
  for (const m of txt.matchAll(/([`'"])(node(?:\.exe)?\s[^`'"\n]*)\1/g))
    for (const target of nodeRunsNonCode(m[2]))
      problems.push(`runs node on "${target.slice(0, 80)}", which is not a code file`);
  // fork(), new Worker(), module.register() and spawn/execFile of node run a file as JavaScript:
  // every path literal in the call must be a code file.
  for (const m of txt.matchAll(
    /\b(fork|Worker|register|dlopen|execFile(?:Sync)?|spawn(?:Sync)?)\s*\)?\s*\(([^)]*)\)/g // also (x.Worker)(…)
  )) {
    if (/^(execFile|spawn)/.test(m[1]) && !/execPath|[`'"]node(\.exe)?[`'"]/.test(m[2])) continue;
    for (const lit of m[2].matchAll(/([`'"])([^`'"\n]+)\1/g)) {
      const why = badSpecifier(unescapeJs(lit[2]), file, false);
      if (why) problems.push(`${m[1]}() ${why}`);
    }
  }
  // A file read can hide its own name: fs["re" + "adFileSync"], fs[name].
  const reads =
    READS_FILE.test(txt) ||
    /\bfs(Promises)?\s*\[/.test(txt) ||
    // data that arrives without a file read: process.env (.env files), JSON.parse, require of .json
    /\bprocess\s*\.\s*env\b|\bJSON\s*\.\s*parse\b|\.json[`'"]/.test(txt) ||
    (!inSource && /\[\s*[`'"][^`'"\n]*[`'"]\s*\+/.test(txt));
  // require(variable) / import(variable) is normal in app code (plugin loaders), so there it only
  // counts next to a file write (decode the font, write a .js file, require it).
  const loadsComputed = DYNAMIC_LOAD.test(txt) && (!inSource || WRITES_FILE.test(txt));
  if (reads && (RUNS_TEXT.test(txt) || loadsComputed))
    problems.push("reads a file and runs or hides code (eval / Function / vm / computed names)");
  if (!inSource && reads && NON_CODE_PATH.test(txt))
    problems.push("reads a font, image or binary file (configs never need to)");
  return problems;
}

// NODE_OPTIONS / .npmrc node-options: --require/--import there runs on every node or npm command.
function nodeOptionsProblems(text) {
  const values = [];
  for (const m of text.matchAll(/\bNODE_OPTIONS\s*=\s*(?:(["'])(.*?)\1|(\S+))/g))
    values.push(m[2] ?? m[3]);
  for (const m of text.matchAll(/^\s*node-options\s*=\s*(.*)$/gim))
    values.push(m[1].trim().replace(/^["']|["']$/g, ""));
  const problems = [];
  for (const value of values)
    for (const target of nodeRunsNonCode(`node ${value} __script__.js`))
      problems.push(
        `NODE_OPTIONS / node-options preloads "${target.slice(0, 80)}", which is not a code file`
      );
  return problems;
}
const ASSET_MAGIC = [
  "wOF2",
  "wOFF",
  "\x00\x01\x00\x00",
  "true",
  "typ1",
  "OTTO",
  "ttcf",
  "\x89PNG",
  "\xff\xd8\xff",
  "GIF8",
  "RIFF",
  "\x00\x00\x01\x00",
  "\x00\x00\x02\x00",
  "BM",
];
const isAvif = (s) => s.slice(4, 12) === "ftypavif" || s.slice(4, 12) === "ftypavis";
// A byte that never appears in text or source code: NUL and the control characters other than
// tab, newline, vertical tab, form feed and carriage return.
const hasBinaryBytes = (s) => /[\x00-\x08\x0e-\x1f]/.test(s);
const IOC_FILES = new Set([
  "temp_auto_push.bat",
  "temp_interactive_push.bat",
  "config.bat",
  "bun_environment.js",
  "setup_bun.js",
  "shai-hulud-workflow.yml",
]);
const BAD_VERSIONS = {
  axios: ["1.14.1", "0.30.4"],
  "html-to-gutenberg": ["4.2.11"],
  "fetch-page-assets": ["1.2.9"],
};
// plain-crypto-js: axios compromise. tailwind-*animation: PolinRider droppers (OpenSourceMalware).
const BAD_PACKAGES = [
  "plain-crypto-js",
  "tailwind-mainanimation",
  "tailwind-autoanimation",
  "tailwindcss-style-animate",
  "tailwind-animationbased",
  "tailwindcss-typography-style",
  "tailwindcss-style-modify",
  "tailwindcss-animate-style",
  "grayavatar",
];
const OBFUSCATION =
  /_0x[0-9a-f]{4,}|global\[['"]!['"]\]|\beval\s*\(|\batob\s*\(|String\.fromCharCode\(|Buffer\.from\([^)]*base64/;
// Source files: only this malware's fingerprints, so legit minified libraries (jQuery, pdf.js) pass.
// Exact PolinRider signatures published by OpenSourceMalware: ("rmcej%otb%",2857687) and
// global['!']='8-270-2';var _$_1e42=  (plus the decoder name and its second seed).
const PAYLOAD_MARKERS =
  /global\[['"](!|_V)['"]\]|global\.[A-Za-z_]{1,2}\s*=\s*(require\b|["']A?\d+-[^"']*["'])|rmcej%otb|Cot%3t=shtP|_\$_1e42|\b1111436\b.*\b3896884\b|\b2857687\b.*\b2667686\b|\bcreateRequire\s*\(\s*import\.meta\.url\s*\)\s*;?\s*\S{200,}/;
// Published C2 / dead-drop strings (domains, wallet addresses, RPC endpoints, IPs). Checked in files
// that should never hold them. One entry per line keeps the list easy to review and diff.
const C2_LIST = [
  "260120.vercel.app",
  "default-configuration.vercel.app",
  "vscode-settings-bootstrap.vercel.app",
  "vscode-settings-config.vercel.app",
  "vscode-bootstrapper.vercel.app",
  "vscode-load-config.vercel.app",
  "audit.checkmarx.cx",
  "chainlink-api-v3.com",
  "X-Payload-B64",
  "api.trongrid.io",
  "fullnode.mainnet.aptoslabs.com",
  "bsc-dataseed.binance.org",
  "bsc-rpc.publicnode.com",
  "TMfKQEd7TJJa5xNZJZ2Lep838vrzrs7mAP",
  "TXfxHUet9pJVU1BgVkBAbrES4YUc1nGzcG",
  "TA48dct6rFW8BXsiLAtjFaVFoSuryMjD3v",
  "0xa322e5f3d311d3080e6f0121063e9adc2490ef1a",
  "0xbe037400670fbf1c32364f762975908dc43eeb38759263e7dfcdabc76380811e",
  "0x3f0e5781d0855fb460661ac63257376db1941b2bb522499e4757ecb3ebd5dce3",
  "166.88.54.158",
  "166.88.134.62",
  "166.88.134.82",
  "166.88.4.2",
  "198.105.127.210",
  "23.27.202.27",
  "23.27.120.142",
  "23.27.13.43",
  "154.91.0.103",
  "136.0.9.8",
  "202.155.8.173",
  "188.43.33.249",
  "146.70.253.107",
  "172.86.116.178",
  "91.218.183.174",
  "194.11.226.41",
];
const C2_STRINGS = new RegExp(
  C2_LIST.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")
);
// Variant seen in the wild that carries none of the published markers (e.g. "EtherHiding"): a config
// that assigns several single-letter globals AND uses eval/require is a loader, not a config.
const LOADER_SHAPE = (txt) =>
  (txt.match(/global\[['"][A-Za-z_!]{1,2}['"]\]\s*=/g) || []).length >= 2 &&
  /\b(eval|require)\s*\(/.test(txt);
// Variant-proof signals: no published marker needed. A real config rarely shows one; a loader shows several.
const WS = "[ \\t\\u00a0\\u2000-\\u200b\\u3000]";
// Runs of escapes are unrolled (4+ \uXXXX, 6+ \xXX) instead of written as `(…){n,}`: a quantified
// group is a nested quantifier, which scanners flag as an unsafe (ReDoS-prone) regex.
const UNICODE_ESC = "\\\\u[0-9a-fA-F]{4}";
const HEX_ESC = "\\\\x[0-9a-fA-F]{2}";
const ESCAPED_STRING_RE = new RegExp(
  [UNICODE_ESC.repeat(4), HEX_ESC.repeat(6), "[A-Za-z0-9+/]{300,}"].join("|")
);
const SIGNALS = {
  "assigns to global/globalThis": /\b(global|globalThis)\s*(\.\w+|\[[^\]]+\])\s*=[^=]/,
  "aliases require/module":
    /(=|,)\s*(require|module)\s*[;,)\n]|\brequire\s*\[|\bmodule\s*\[\s*["'`]/,
  "process/network module or spawn":
    /['"`](node:)?(child_process|net|dgram|tls|vm|dns|worker_threads|https?|http2|zlib)['"`]|\b(spawn|spawnSync|execSync|execFile|execFileSync)\s*\(/,
  "dynamic code (Function, vm, eval)":
    /\bnew\s+Function\s*\(|\bFunction\s*\(\s*['"`]|\.constructor\s*\(\s*['"`]|\bvm\.run|runIn(This|New)Context|\beval\b/,
  "escaped-string obfuscation": ESCAPED_STRING_RE,
};
const signalsOf = (t) => {
  const hits = Object.entries(SIGNALS)
    .filter(([, re]) => re.test(t))
    .map(([k]) => k);
  if ((t.match(/0x[0-9a-fA-F]{2,}/g) || []).length >= 40) hits.push("big hex-literal table");
  return hits;
};
const STRONG = ["escaped-string obfuscation", "big hex-literal table"];
const SHELL_FETCH =
  /\b(curl|wget|iwr|Invoke-WebRequest|Invoke-Expression|iex|powershell|pwsh|certutil|mshta|bitsadmin)\b|node\s+(-e|--eval)\b|\|\s*(ba|z)?sh\b|\bbase64\b|\beval\b/i;

// Oversized files never pass silently. `small` files (configs, manifests, VS Code files) over 5 MB are
// blocked; other text over 50 MB is blocked. Returns null when the file was not read.
const mb = (n) => (n / 1024 / 1024).toFixed(1);
function readText(file, small = false) {
  const size = statSync(file).size;
  if (small && size > SMALL_FILE_MAX) {
    block(file, `is ${mb(size)} MB — this kind of file is normally tiny (padding hides a payload)`);
    return null;
  }
  if (size > MAX_READ) {
    block(file, `is ${mb(size)} MB — too large to scan, check it by hand or remove it`);
    return null;
  }
  return readFileSync(file, "utf8");
}
const isLfsPointer = (s) => s.startsWith("version https://git-lfs");

function checkTasksJson(file) {
  const txt = readText(file, true);
  if (txt === null) return;
  if (/folderOpen/.test(txt))
    block(file, 'VS Code task auto-runs on folder open ("runOn": "folderOpen")');
  // A task can split it up ("command": "node", "args": ["x.woff2"]), so read all string values as one line.
  // Values only (a key is a string followed by ":"), so "command": "node", "args": [...] reads as "node …".
  // Strings are read one after another; a lookahead in the regex itself would re-match mid-string.
  const strings = [];
  for (const m of txt.matchAll(/"((?:[^"\\]|\\.)*)"/g))
    if (!/^\s*:/.test(txt.slice(m.index + m[0].length))) strings.push(m[1].replace(/\\"/g, '"'));
  for (const target of nodeRunsNonCode(strings.join(" ")))
    block(file, `VS Code task runs node on "${target.slice(0, 80)}", which is not a code file`);
  if (
    /\b(curl|wget|iwr|Invoke-WebRequest)\b[^"]*\|\s*(ba|z)?sh\b|\bnode\s+(-e|--eval)\b/i.test(txt)
  )
    block(file, "VS Code task downloads or evals code");
  if (C2_STRINGS.test(txt)) block(file, "VS Code task references a known PolinRider C2 address");
}

// PolinRider adds its hidden orchestrator to .gitignore so it is never committed.
function checkGitignore(file) {
  // Plain string comparison on each trimmed line (no regex built from a variable).
  const txt = readText(file, true);
  if (txt === null) return;
  const lines = txt.split(/\r?\n/).map((l) => l.trim().replace(/^\//, ""));
  const hits = [
    "config.bat",
    "temp_auto_push.bat",
    "temp_interactive_push.bat",
    "branch_structure.json",
  ].filter((n) => lines.includes(n));
  if (hits.length)
    block(
      file,
      `.gitignore lists ${hits.join(", ")} — PolinRider's infection fingerprint (it hides its helper scripts from git)`
    );
}

function checkVscodeSettings(file) {
  const txt = readText(file, true);
  if (txt !== null && /"task\.allowAutomaticTasks"\s*:\s*"on"/.test(txt))
    block(file, "workspace forces automatic tasks on");
}

// THE decisive font/image check. The PolinRider loader runs a "font" with `node file` or require(),
// and Node can only run a file whose text parses as JavaScript. A real font or image never parses
// (its binary header is not valid source), however its first bytes are crafted: header tricks like
// `true/*\x01*/` only fool signature checks, not the parser. So each asset is COMPILED exactly as
// Node's CommonJS loader would read it (BOM and #! line stripped, module wrapper parameters) and
// blocked if it compiles. compileFunction builds the function without calling it: nothing runs.
const CJS_PARAMS = ["exports", "require", "module", "__filename", "__dirname"];
// Code constructs that never occur by chance in binary font/image data (each is 5+ exact bytes).
// Checked on binary assets only (SVG is text and returns before this check).
const EMBEDDED_SCRIPT =
  /\brequire\s*\(|\bimport\s*\(|\beval\s*\(|\bnew\s+Function\b|child_process|module\.exports|process\.(?:env|argv|exit)\b|global\[['"]|String\.fromCharCode|\batob\s*\(|\bfetch\s*\(|\bfunction\s*\w*\s*\(|XMLHttpRequest|\bconsole\.\w+\s*\(/;
function runsAsJavaScript(buf) {
  let src = buf.toString("utf8");
  if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
  if (src.startsWith("#!")) src = src.replace(/^#![^\n]*/, "");
  if (!src.trim()) return false; // an empty file runs nothing
  // First with the CommonJS wrapper parameters, then without them: Node 22+ re-runs as an ES module
  // a file that redeclares a wrapper name (`const require = …`), which only fails the first form.
  let lastError;
  for (const params of [CJS_PARAMS, []]) {
    try {
      compileFunction(src, params);
      return true;
    } catch (err) {
      lastError = err;
    }
  }
  // Node 22+ also re-runs a file that only fails because it uses ES-module syntax. Check the module
  // form: import/export statements become no-ops, top-level await goes inside an async function.
  if (!ESM_ERROR.test(String(lastError && lastError.message))) return false;
  try {
    compileFunction(`return (async () => {\n${esmToScript(src)}\n})`, []);
    return true;
  } catch (err) {
    // Still failing on module syntax: a form esmToScript does not rewrite. Count it as JavaScript
    // (fail closed) unless the file has an `import os` line, which is Python and never valid JS.
    return ESM_ERROR.test(err.message) && !/^[ \t]*import[ \t]+[\w$.]+[ \t]*;?[ \t]*$/m.test(src);
  }
}
const ESM_ERROR =
  /Cannot use import statement|Unexpected token 'export'|import\.meta|await is only valid/;
const STR = String.raw`(["'])[^"'\n]*\1`;
const esmToScript = (src) =>
  src
    .replace(
      new RegExp(
        String.raw`^\s*import\s+(?:[\w$]+\s*,?\s*)?(?:\{[^}]*\}|\*\s*as\s+[\w$]+)?\s*(?:from\s*)?${STR}\s*(?:(?:with|assert)\s*\{[^}]*\}\s*)?;?`,
        "gm"
      ),
      ";"
    )
    .replace(
      new RegExp(
        String.raw`^\s*export\s*(?:\*\s*(?:as\s+[\w$]+\s*)?|\{[^}]*\}\s*)(?:from\s*${STR})?\s*;?`,
        "gm"
      ),
      ";"
    )
    .replace(/^\s*export\s+default\s+/gm, "void ")
    .replace(/^\s*export\s+(?=(?:async\s+)?function|class\b|const\b|let\b|var\b)/gm, "")
    .replace(/\bimport\.meta\b/g, "({})");

// Size fields a real file carries in its header. A script disguised as a font would have to make
// these equal its own length; checked as an extra layer behind runsAsJavaScript().
function headerSizeProblem(buf, ext) {
  const size = buf.length;
  const tag = buf.toString("latin1", 0, 4);
  if ((tag === "wOFF" || tag === "wOF2") && size >= 12)
    return buf.readUInt32BE(8) === size ? null : "WOFF length field does not match the file size";
  if (tag.startsWith("BM") && size >= 6) {
    const declared = buf.readUInt32LE(2); // 0 is allowed by some writers
    return declared === 0 || declared === size
      ? null
      : "BMP size field does not match the file size";
  }
  if (ext === ".eot" && size >= 4)
    return buf.readUInt32LE(0) === size ? null : "EOT size field does not match the file size";
  // TrueType/OpenType: the table directory and every table it lists must lie inside the file.
  if (["\x00\x01\x00\x00", "true", "typ1", "OTTO"].includes(tag) && size >= 12) {
    const numTables = buf.readUInt16BE(4);
    if (numTables === 0 || 12 + 16 * numTables > size) return "font table directory is invalid";
    for (let i = 0; i < numTables; i++) {
      const rec = 12 + 16 * i;
      if (buf.readUInt32BE(rec + 8) + buf.readUInt32BE(rec + 12) > size)
        return "font table points outside the file";
    }
  }
  return null;
}

// Fonts, images, SVGs and .llf files. Each layer is enough on its own to block a disguised script.
function checkAsset(file) {
  const ext = extname(file).toLowerCase();
  const size = statSync(file).size;
  if (size > MAX_READ) {
    block(file, `is ${mb(size)} MB — too large to scan, check it by hand or remove it`);
    return;
  }
  const buf = readFileSync(file);
  if (!buf.length) return;
  // 1. Runs as JavaScript -> it is a script, whatever its header claims.
  if (runsAsJavaScript(buf)) {
    block(file, `${ext} file is valid JavaScript — a disguised script, not a real ${ext}`);
    return;
  }
  // 2. Malware markers and C2 addresses inside the file's bytes.
  const raw = buf.toString("latin1");
  if (PAYLOAD_MARKERS.test(raw)) block(file, "contains a known PolinRider payload signature");
  if (C2_STRINGS.test(raw)) block(file, "references a known PolinRider C2 address");
  if (ext === ".svg") {
    if (/<script\b|javascript:/i.test(buf.toString("utf8"))) block(file, "SVG contains a script");
    return; // SVG is text: no binary signature to check
  }
  // 2b. Script text carried inside a binary font/image (a payload container for a loader elsewhere).
  // Real fonts and images hold no readable code: WOFF2 is compressed, TTF text is names/copyright.
  if (EMBEDDED_SCRIPT.test(raw)) {
    block(
      file,
      `${ext} file carries embedded script code — a payload container, not a real ${ext}`
    );
    return;
  }
  const start = raw.slice(0, 64);
  if (isLfsPointer(start)) return;
  // 3. A real signature (EOT keeps its magic at byte 34), followed by binary header bytes.
  const signed =
    ext === ".llf"
      ? false // no real font format uses .llf: it only exists as a PolinRider payload
      : ext === ".eot"
        ? start.slice(34, 36) === "LP"
        : ASSET_MAGIC.some((m) => start.startsWith(m)) || isAvif(start);
  if (!signed || !hasBinaryBytes(start)) {
    block(file, `not a real ${ext} file (no valid font/image header — likely a disguised script)`);
    return;
  }
  // 4. Header size fields agree with the real file.
  const problem = headerSizeProblem(buf, ext);
  if (problem) block(file, `${problem} — not a real ${ext} file`);
}

// Backup payload hiding in a spell-checker dictionary: a real word list has short lines.
function checkDict(file) {
  const txt = readText(file, true);
  if (txt === null) return;
  if (longestLine(txt) > 400 || PAYLOAD_MARKERS.test(txt) || OBFUSCATION.test(txt))
    block(file, "spellright.dict holds code (backup payload), not a word list");
}

function checkConfig(file) {
  const txt = readText(file, true);
  if (txt === null) return;
  if (PAYLOAD_MARKERS.test(txt)) block(file, "contains a known PolinRider payload signature");
  // The execution path of the font attack: a config that loads a non-code file as code.
  for (const why of codeLoadProblems(txt, file, false)) flag(file, `config ${why}`);
  // Configs never need to build and run code at runtime; the source of the text (a .json string,
  // an env var, a decoded font) does not matter.
  if (RUNS_TEXT.test(txt))
    flag(file, "config builds and runs code at runtime (eval / Function / vm / hidden names)");
  if (LOADER_SHAPE(txt))
    flag(file, "config assigns several single-letter globals and uses eval/require (loader shape)");
  if (C2_STRINGS.test(txt)) block(file, "config references a known PolinRider C2 address");
  if (/\bcreateRequire\s*\(/.test(txt.replace(/\/\/.*$/gm, "")))
    block(file, "config uses createRequire() — the loader shim this malware injects");
  const longest = longestLine(txt);
  if (longest > 1000) block(file, `config has a ${longest}-character line (hidden payload)`);
  else if (new RegExp(WS + "{150,}\\S").test(txt))
    block(file, "config hides code after a long run of blank space");
  if (OBFUSCATION.test(txt)) block(file, "config contains eval/obfuscation patterns");
  const sig = signalsOf(txt);
  if (sig.length >= 2 || sig.some((s) => STRONG.includes(s)))
    block(file, `config shows loader behaviour: ${sig.join("; ")}`);
  else if (sig.length === 1)
    warn(file, `config shows one loader-like behaviour (${sig[0]}). Check it by hand.`);
}

function checkSource(file) {
  const txt = readText(file);
  if (txt === null || isGuardCopy(txt)) return;
  if (PAYLOAD_MARKERS.test(txt)) {
    block(file, "contains a known malware loader fingerprint");
    return;
  }
  if (C2_STRINGS.test(txt)) block(file, "references a known PolinRider C2 address");
  for (const why of codeLoadProblems(txt, file, true)) flag(file, `source ${why}`);
  if ((txt.match(/_0x[0-9a-f]{4,}/g) || []).length > 50) {
    block(file, "heavily obfuscated (_0x… identifiers)");
    return;
  }
  if (new RegExp("\\S" + WS + "{150,}\\S{40,}").test(txt))
    flag(file, "code hidden after a long run of blank space");
  const sig = signalsOf(txt);
  const minified = txt.split("\n").some((l) => l.length > 500); // legit minified libraries are covered by the marker checks above
  if (!minified && sig.includes("assigns to global/globalThis") && sig.length >= 2)
    flag(file, `source assigns globals and shows loader behaviour: ${sig.join("; ")}`);
}

function checkPackageJson(file) {
  const txt = readText(file, true);
  if (txt === null) return;
  let pkg;
  try {
    pkg = JSON.parse(txt);
  } catch {
    notScanned(file, "is not valid JSON, so its scripts and dependencies could not be checked");
    return;
  }
  for (const [name, cmd] of Object.entries(pkg.scripts || {})) {
    if (typeof cmd !== "string") continue;
    if (/^(pre|post)?install$|^prepare$|^prepublish$/.test(name) && SHELL_FETCH.test(cmd))
      block(file, `"${name}" script downloads or executes code: ${cmd.slice(0, 80)}`);
    for (const target of nodeRunsNonCode(cmd))
      flag(
        file,
        `"${name}" script runs node on "${target.slice(0, 80)}", which is not a code file`
      );
    if (INLINE_LOADS.test(cmd))
      flag(
        file,
        `"${name}" script runs inline node code that loads or evaluates a file: ${cmd.slice(0, 80)}`
      );
    for (const why of nodeOptionsProblems(cmd)) flag(file, `"${name}" script: ${why}`);
  }
  // main / bin / exports / imports: what require("pkg"), require("#name") or the bin command runs.
  for (const field of ["main", "bin", "exports", "imports"]) {
    const entries = [];
    const collect = (v) => {
      if (typeof v === "string") entries.push(v);
      else if (v && typeof v === "object") Object.values(v).forEach(collect);
    };
    collect(pkg[field]);
    for (const entry of entries) {
      const why = badSpecifier(/^\.{0,2}\//.test(entry) ? entry : `./${entry}`, file, true);
      if (why) flag(file, `entry point "${field}" ${why}`);
    }
  }
  if (C2_STRINGS.test(JSON.stringify(pkg.scripts || {})))
    block(file, "package script references a known PolinRider C2 address");
  const deps = {
    ...pkg.dependencies,
    ...pkg.devDependencies,
    ...pkg.optionalDependencies,
  };
  for (const bad of BAD_PACKAGES)
    if (deps[bad]) block(file, `depends on known-malicious package ${bad}`);
}

function checkLockfile(file) {
  const txt = readText(file);
  if (txt === null) return;
  if (C2_STRINGS.test(txt)) block(file, "lockfile references a known PolinRider C2 address");
  for (const bad of BAD_PACKAGES)
    if (txt.includes(bad)) block(file, `lockfile contains known-malicious package ${bad}`);
  for (const [name, versions] of Object.entries(BAD_VERSIONS)) {
    for (const v of versions) {
      const esc = v.replace(/\./g, "\\.");
      const re = new RegExp(
        `node_modules/${name}"\\s*:\\s*\\{\\s*"version"\\s*:\\s*"${esc}"|[\\s"'/]${name}@${esc}\\b|^"?${name}@[^\\n]*\\n\\s+version:?\\s+"?${esc}"?\\s*$`,
        "m"
      );
      if (re.test(txt)) block(file, `lockfile pins compromised ${name}@${v}`);
    }
  }
}

function checkNodeModules(dir) {
  for (const bad of BAD_PACKAGES)
    if (existsSync(join(dir, bad))) block(join(dir, bad), "known-malicious package is installed");
  for (const [name, versions] of Object.entries(BAD_VERSIONS)) {
    const pj = join(dir, name, "package.json");
    if (!existsSync(pj)) continue;
    try {
      const v = JSON.parse(readFileSync(pj, "utf8")).version;
      if (versions.includes(v)) block(pj, `compromised ${name}@${v} is installed`);
    } catch (err) {
      notScanned(
        pj,
        `could not be read, so the installed ${name} version was not checked (${err.code || err.name})`
      );
    }
  }
}

// Shell, PowerShell, Python and batch scripts: the malware's helpers call home from these too.
const SCRIPT_EXTS = new Set([
  ".sh",
  ".bash",
  ".zsh",
  ".ps1",
  ".psm1",
  ".py",
  ".bat",
  ".cmd",
  ".vbs",
]);
// .npmrc node-options and NODE_OPTIONS in .env files preload a module into every node process.
function checkNodeOptions(file) {
  const txt = readText(file);
  if (txt === null) return;
  for (const why of nodeOptionsProblems(txt)) block(file, why);
}

function checkScript(file) {
  const txt = readText(file);
  if (txt === null) return;
  if (C2_STRINGS.test(txt)) block(file, "script references a known PolinRider C2 address");
  if (PAYLOAD_MARKERS.test(txt))
    block(file, "script contains a known PolinRider payload signature");
}

// Git hooks (husky, .githooks) are shell scripts that run on every commit.
const GIT_HOOK_DIRS = new Set([".husky", ".githooks"]);
function checkHook(file) {
  const txt = readText(file);
  if (txt === null) return;
  for (const target of nodeRunsNonCode(txt))
    block(file, `git hook runs node on "${target.slice(0, 80)}", which is not a code file`);
  if (INLINE_LOADS.test(txt)) block(file, "git hook runs inline node code that loads a file");
  for (const why of nodeOptionsProblems(txt)) block(file, `git hook: ${why}`);
  checkOpaque(file);
}

// Every other file (.dat, .bin, .fnt, .txt, no extension, …). Node runs whatever it is pointed at,
// and fork(), Worker, package "imports", hooks and the rest are too many doors to list one by one.
// So the payload itself is blocked: a non-code file that compiles as JavaScript (never run, see
// runsAsJavaScript) and contains script code is a hidden script, however it would be loaded.
// "Contains script code": any call or tagged template (r("x"), r`x`), an arrow function, or a
// runtime name. Plain data that happens to compile ("22", "dist", "example.com", CSV) has none of these.
const SCRIPT_HINT =
  /\b(process|constructor|globalThis|import|this|require|module|exports|eval|Function)\b|=>|[\w$\])}]\s*(\?\.\s*)?[(`]/;
// Native code (Windows PE, ELF, Mach-O, WebAssembly) under a name that is not a native file type:
// process.dlopen() or WebAssembly runs it without any JavaScript in the file.
const NATIVE_EXTS = new Set([".exe", ".dll", ".so", ".dylib", ".node", ".wasm"]);
function head(file, n) {
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(n);
    return buf.subarray(0, readSync(fd, buf, 0, n, 0));
  } finally {
    closeSync(fd);
  }
}
function nativeBinary(buf) {
  if (buf.length >= 64 && buf[0] === 0x4d && buf[1] === 0x5a) {
    const pe = buf.readUInt32LE(0x3c);
    if (pe + 4 <= buf.length && buf.toString("latin1", pe, pe + 4) === "PE\0\0")
      return "Windows executable";
  }
  const magic = buf.length >= 4 ? buf.readUInt32BE(0) : 0;
  if (magic === 0x7f454c46) return "Linux executable";
  if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe].includes(magic)) return "macOS executable";
  if (magic === 0x0061736d) return "WebAssembly module";
  return null;
}
function checkOpaque(file) {
  const size = statSync(file).size;
  if (!size) return;
  const ext = cleanExt(basename(file));
  // Native code first, from the header alone: it can never compile as JavaScript (its first bytes
  // are not valid source), so a real .exe/.dll/.node of any size is done here.
  const native = nativeBinary(head(file, 4096));
  if (native) {
    if (!NATIVE_EXTS.has(ext))
      block(file, `is a ${native} named ${ext || "(no extension)"} — native code in disguise`);
    return;
  }
  if (size > MAX_READ) {
    notScanned(file, `is ${mb(size)} MB — too large to check whether it hides a script`);
    return;
  }
  const buf = readFileSync(file);
  if (!runsAsJavaScript(buf)) return;
  const text = buf.toString("utf8");
  if (EMBEDDED_SCRIPT.test(text) || SCRIPT_HINT.test(text))
    flag(
      file,
      `is not a code file (${cleanExt(basename(file)) || "no extension"}) but is valid JavaScript with script code — a hidden script`
    );
}

// A config, manifest or VS Code file that is a symlink can load code from outside the project.
const isSensitiveName = (name, dir) =>
  CONFIG_RE.test(name) ||
  name === "package.json" ||
  name === ".npmrc" ||
  name === ".gitignore" ||
  basename(dir) === ".vscode" ||
  basename(dir) === ".githooks" ||
  IOC_FILES.has(name);

function checkSymlink(full, name, dir) {
  let target = "?";
  try {
    target = readlinkSync(full);
  } catch {}
  if (isSensitiveName(name, dir))
    block(full, `is a symbolic link (to ${target}) — a config or hook must be a real file`);
  else notScanned(full, `is a symbolic link (to ${target}) and was not followed or scanned`);
}

// payloadOnly: inside build output on a laptop (dist/, .next/, …) only payload files are checked —
// a hidden script or disguised native binary placed there and loaded from a config.
function walk(dir, depth, payloadOnly = false) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    notScanned(dir, `folder could not be read, so it was not scanned (${err.code || err.name})`);
    return;
  }
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isSymbolicLink()) {
      checkSymlink(full, e.name, dir);
      continue;
    }
    if (e.isDirectory()) {
      // Third-party: a package's own .vscode folder is not opened as a workspace; its tasks.json is
      // still checked below and blocks if it auto-runs.
      if (e.name === ".vscode")
        flag(
          full,
          "policy: .vscode folders are not allowed (it is the PolinRider trigger). Rename it: mv .vscode .vscode.disabled-polinrider"
        );
      if (e.name === "node_modules") {
        checkNodeModules(full);
        continue;
      }
      if (ALWAYS_SKIP.has(e.name)) continue;
      if (depth > MAX_DEPTH) {
        // A folder too deep to scan is a hiding place, so it blocks in both modes.
        block(
          full,
          `is nested deeper than ${MAX_DEPTH} folders — too deep to scan, move or remove it`
        );
        continue;
      }
      walk(full, depth + 1, payloadOnly || (BUILD_DIRS.has(e.name) && !IN_CI));
      continue;
    }
    if (!e.isFile() || full === SELF) continue;
    if (e.name.startsWith("._")) continue; // macOS metadata (AppleDouble), not real content
    const name = e.name,
      ext = cleanExt(name);
    try {
      if (payloadOnly) {
        if (ASSET_EXTS.has(ext)) checkAsset(full);
        else if (!CODE_EXTS.has(ext) && !LOADABLE_EXTS.has(ext) && ext !== ".map")
          checkOpaque(full);
        continue;
      }
      if (IOC_FILES.has(name)) block(full, "known malware helper file");
      else if (GIT_HOOK_DIRS.has(basename(dir))) checkHook(full);
      else if (name === "tasks.json" && basename(dir) === ".vscode") checkTasksJson(full);
      else if (name === "settings.json" && basename(dir) === ".vscode") checkVscodeSettings(full);
      else if (name === ".gitignore") checkGitignore(full);
      else if (
        name === "spellright.dict" ||
        (name.endsWith(".dict") && basename(dir) === ".vscode")
      )
        checkDict(full);
      else if (ASSET_EXTS.has(ext)) checkAsset(full);
      else if (CONFIG_RE.test(name)) checkConfig(full);
      else if (name === "package.json") checkPackageJson(full);
      else if (
        name === "package-lock.json" ||
        name === "npm-shrinkwrap.json" ||
        name === "yarn.lock" ||
        name === "pnpm-lock.yaml" ||
        name === "bun.lock"
      )
        checkLockfile(full);
      else if (name === ".npmrc" || /^\.env(\.|$)/.test(name)) {
        checkNodeOptions(full);
        checkOpaque(full);
      } else if (CODE_EXTS.has(ext) || ext === ".snap")
        checkSource(full); // jest snapshots are JS
      else if (SCRIPT_EXTS.has(ext)) {
        checkScript(full);
        checkOpaque(full); // node runs a .sh file too if pointed at it
      } else if (!LOADABLE_EXTS.has(ext)) checkOpaque(full);
    } catch (err) {
      // Fail closed in spirit: a file the guard could not read is reported, never silently passed.
      notScanned(full, `could not be read, so it was not scanned (${err.code || err.name})`);
    }
  }
}

walk(root, 0);

if (findings.length) {
  console.error(
    "\n\x1b[41m\x1b[37m dev-guard: BLOCKED \x1b[0m  This project shows signs of malware. The command was NOT run.\n"
  );
  for (const f of [...new Set(findings)]) console.error("  ✗ " + f);
  console.error(
    "\nDo not open this folder in VS Code/Cursor and do not run npm here. Ask the team lead before touching it.\n"
  );
  process.exit(1);
}
for (const w of [...new Set(warnings)]) console.error("\x1b[33m  ! " + w + "\x1b[0m");
console.log(
  "dev-guard: clean ✓" +
    (warnings.length ? " (with " + warnings.length + " warning(s) to check by hand)" : "")
);
