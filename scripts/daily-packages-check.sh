#!/usr/bin/env bash
# daily-packages-check.sh — daily laptop check against the PolinRider / Contagious Interview malware.
# Checks what the repo guards cannot see: editor extensions, editor user settings, global npm packages,
# and every project folder on the laptop. Uses guard.mjs as the scanner.
# Version: 1.0.3 (2026-10-20). Mac, Linux, and Windows (Git Bash). Needs bash, node; npm optional.
#
# Read-only: it changes nothing on the laptop except its own folder (~/.dev-guard: reports and
# baselines). No network calls, no secrets.
# Exit codes (so a scheduled task can tell them apart):
#   0 = all clean
#   1 = PROBLEM: malware signs, a dangerous setting, or a changed guard.mjs (act on it now)
#   2 = could not run (Node.js or guard.mjs missing)
#   3 = no problems, but items to check by hand (new extensions or packages, settings to tighten)
#
# Setup (once):
#   mkdir -p ~/.dev-guard && cp guard.mjs daily-packages-check.sh ~/.dev-guard/
#   bash ~/.dev-guard/daily-packages-check.sh            # first run records a baseline
# Optional settings (environment variables):
#   DEV_GUARD_PROJECTS   folders that hold your projects, separated by ":"   (default: ~/Desktop ~/projects ~/code ~/src ~/dev)
#                        Windows (Git Bash): write folders as /c/..., NOT C:/... or C:\..., because ":" separates
#                        the folders. Example for projects in C:\Worktemp:
#                            DEV_GUARD_PROJECTS=/c/Worktemp bash ~/.dev-guard/daily-packages-check.sh
#                        Several folders:  DEV_GUARD_PROJECTS=/c/Worktemp:/c/Users/me/code
#   DEV_GUARD_SHA256     approved SHA-256 of guard.mjs                        (default: the 1.6.2 hash below)
# Run it daily:
#   Mac/Linux (cron):  crontab -e   then add:   30 9 * * 1-5  bash ~/.dev-guard/daily-packages-check.sh >/dev/null 2>&1
#   Windows:           Task Scheduler > Create Basic Task > Daily > Start a program:
#                      "C:\Program Files\Git\bin\bash.exe"
#                      arguments:  -lc "DEV_GUARD_PROJECTS=/c/Worktemp bash ~/.dev-guard/daily-packages-check.sh"
# Read the result in ~/.dev-guard/report-<date>.txt (the newest one is also ~/.dev-guard/latest-report.txt).

set -u
export LC_ALL=C # stable sort order, so today's list can be compared with the last run
ESC=$(printf '\033')
# Windows (Git Bash): turn C:\... paths from Windows tools into /c/... paths.
upath() { if command -v cygpath >/dev/null 2>&1; then cygpath -u "$1"; else printf '%s' "$1"; fi; }
STATE="${DEV_GUARD_HOME:-$HOME/.dev-guard}"
GUARD="$STATE/guard.mjs"
EXPECTED="${DEV_GUARD_SHA256:-bfeb5f9d21480b981cd760f09e44224653eed5ee01fdc20aa3e84a52426aeacd}"
DEFAULT_ROOTS="$HOME/Desktop:$HOME/projects:$HOME/code:$HOME/src:$HOME/dev"
IFS=':' read -r -a ROOTS <<< "${DEV_GUARD_PROJECTS:-$DEFAULT_ROOTS}"

mkdir -p "$STATE" || exit 2
REPORT="$STATE/report-$(date +%Y-%m-%d).txt"
: > "$REPORT"
PROBLEMS=0
NOTES=0
say() { printf '%s\n' "$*" | tee -a "$REPORT"; }
problem() { PROBLEMS=$((PROBLEMS + 1)); say "  [PROBLEM] $*"; }
note() { NOTES=$((NOTES + 1)); say "  [check]   $*"; }
sha() { tr -d '\r' < "$1" | { if command -v sha256sum >/dev/null 2>&1; then sha256sum; else shasum -a 256; fi; } | cut -c1-64; }
# Runs the guard on a folder. $2 = "ci": third-party code (extensions, global packages) — also scans dist/,
# build/, out/ (they ship code there), and read-and-run heuristics only warn on vendor bundles.
scan() {
  local out rc
  if [ "${2:-}" = "ci" ]; then out=$(CI=1 DEV_GUARD_THIRD_PARTY=1 node "$GUARD" "$1" 2>&1); else out=$(env -u CI -u GITHUB_ACTIONS node "$GUARD" "$1" 2>&1); fi
  rc=$?
  out=$(printf '%s\n' "$out" | sed "s/${ESC}\[[0-9;]*m//g")
  if [ $rc -eq 1 ]; then
    problem "$3: malware signs found"
    printf '%s\n' "$out" | grep -E '✗' | sed 's/^ */              /' | tee -a "$REPORT"
  elif [ $rc -ne 0 ]; then
    note "$3: could not be scanned (guard exit $rc)"
  fi
  printf '%s\n' "$out" | grep -E '^ *!' | sed 's/^ */              warning: /' >> "$REPORT"
}
# Compares today's list with the last run and reports what is new. $1 = name, $2 = file with today's list.
compare() {
  local base="$STATE/baseline-$1.txt" added
  if [ -f "$base" ]; then
    added=$(comm -13 "$base" "$2")
    if [ -n "$added" ]; then
      note "new since the last check ($1) — did YOU install these?"
      printf '%s\n' "$added" | sed 's/^/              + /' | tee -a "$REPORT"
    fi
  else
    say "  first run: recorded $(wc -l < "$2" | tr -d ' ') item(s) as the baseline for $1"
  fi
  cp "$2" "$base"
}

say "dev-guard daily check — $(date '+%Y-%m-%d %H:%M') on $(hostname)"
say ""

# ---- 0. The scanner itself must be the approved guard ----
say "== Guard"
if ! command -v node >/dev/null 2>&1; then say "  Node.js is not installed: cannot run the checks."; exit 2; fi
if [ ! -f "$GUARD" ]; then say "  $GUARD is missing. Copy the approved guard.mjs there."; exit 2; fi
ACTUAL=$(sha "$GUARD")
if [ "$ACTUAL" != "$(printf '%s' "$EXPECTED" | tr 'A-F' 'a-f')" ]; then
  say "  [PROBLEM] guard.mjs does not match the approved hash ($ACTUAL). Someone changed it. Stopping."
  exit 1
fi
say "  ok: guard.mjs matches the approved hash"
say ""

# ---- 1. Editor extensions (VS Code, Cursor, Windsurf, VSCodium) ----
say "== Editor extensions"
TMP_LIST="$STATE/.today.txt"
found_editor=0
for entry in "vscode:.vscode" "cursor:.cursor" "windsurf:.windsurf" "vscodium:.vscode-oss"; do
  id=${entry%%:*}
  dir="$HOME/${entry#*:}/extensions"
  [ -d "$dir" ] || continue
  found_editor=1
  ls -1 "$dir" | grep -vE '^\.|^extensions\.json$' | sort > "$TMP_LIST"
  say "  $id: $(wc -l < "$TMP_LIST" | tr -d ' ') extension(s) in $dir"
  base="$STATE/baseline-extensions-$id.txt"
  if [ -f "$base" ]; then to_scan=$(comm -13 "$base" "$TMP_LIST"); else to_scan=$(cat "$TMP_LIST"); fi
  compare "extensions-$id" "$TMP_LIST"
  # Scan only new or updated extensions (all of them on the first run). A here-string, not a pipe,
  # keeps the loop in this shell so the problem count is kept.
  while IFS= read -r ext; do
    if [ -n "$ext" ] && [ -d "$dir/$ext" ]; then scan "$dir/$ext" ci "extension $ext ($id)"; fi
  done <<< "$to_scan"
done
[ $found_editor -eq 0 ] && say "  no VS Code-family editor found"
say ""

# ---- 2. Editor user settings: automatic tasks must be off ----
say "== Editor user settings"
for app in Code Cursor Windsurf VSCodium; do
  for udir in "$HOME/Library/Application Support/$app/User" "$HOME/.config/$app/User" "$(upath "${APPDATA:-/nonexistent}")/$app/User"; do
    [ -d "$udir" ] || continue
    s="$udir/settings.json"
    if [ -f "$s" ] && grep -qE '"task\.allowAutomaticTasks"[[:space:]]*:[[:space:]]*"on"' "$s"; then
      problem "$app: user settings turn automatic tasks ON ($s)"
    elif [ -f "$s" ] && grep -qE '"task\.allowAutomaticTasks"[[:space:]]*:[[:space:]]*"off"' "$s"; then
      say "  ok: $app has automatic tasks off"
    else
      note "$app: add  \"task.allowAutomaticTasks\": \"off\"  to $s"
    fi
    t="$udir/tasks.json"
    if [ -f "$t" ] && grep -q 'folderOpen' "$t"; then problem "$app: a user-level task runs on folder open ($t)"; fi
  done
done
say ""

# ---- 3. Global npm / pnpm packages ----
say "== Global packages"
if command -v npm >/dev/null 2>&1; then
  groot=$(upath "$(cd "$STATE" && npm root -g 2>/dev/null)")
  if [ -n "$groot" ] && [ -d "$groot" ]; then
    { ls -1 "$groot" | grep -v '^@'; for s in "$groot"/@*/; do [ -d "$s" ] && ls -1 "$s" | sed "s|^|$(basename "$s")/|"; done; } 2>/dev/null | grep -v '^\.' | sort > "$TMP_LIST"
    say "  npm: $(wc -l < "$TMP_LIST" | tr -d ' ') global package(s) in $groot"
    compare "npm-global" "$TMP_LIST"
    scan "$groot" ci "global npm packages"
  else
    say "  npm: no global packages installed"
  fi
  if [ "$(cd "$STATE" && npm config get ignore-scripts 2>/dev/null)" != "true" ]; then
    note "npm runs install scripts. Turn them off:  npm config set ignore-scripts true"
  else
    say "  ok: npm ignore-scripts is on"
  fi
else
  say "  npm not found"
fi
if command -v pnpm >/dev/null 2>&1; then
  proot=$(upath "$(cd "$STATE" && pnpm root -g 2>/dev/null)")
  [ -n "$proot" ] && [ -d "$proot" ] && scan "$proot" ci "global pnpm packages"
fi
say ""

# ---- 4. Every project folder on the laptop ----
say "== Projects"
count=0
for r in "${ROOTS[@]}"; do
  if [ ! -d "$r" ]; then
    # Default folders that don't exist are fine; a folder you set yourself must exist.
    if [ -n "${DEV_GUARD_PROJECTS:-}" ]; then
      case "$r" in
        [A-Za-z] | [A-Za-z]\\* | [\\/]*\\*) note "\"$r\" in DEV_GUARD_PROJECTS looks like a Windows path. Write it as /c/... (\":\" separates folders)" ;;
        *) note "project folder \"$r\" from DEV_GUARD_PROJECTS does not exist, so it was not scanned" ;;
      esac
    fi
    continue
  fi
  # A project is a folder with package.json; skip dependencies and build output.
  while IFS= read -r pj; do
    proj=$(dirname "$pj")
    count=$((count + 1))
    scan "$proj" local "project $proj"
  done < <(find "$r" -maxdepth 4 \( -name node_modules -o -name .git -o -name dist -o -name build -o -name .next \) -prune -o -name package.json -type f -print 2>/dev/null)
done
say "  scanned $count project(s) under: ${ROOTS[*]}"
say ""

# ---- Summary ----
cp "$REPORT" "$STATE/latest-report.txt"
if [ $PROBLEMS -gt 0 ]; then
  say "RESULT: $PROBLEMS problem(s), $NOTES item(s) to check. Turn off Wi-Fi if you did not expect this, and tell the team lead."
  exit 1
elif [ $NOTES -gt 0 ]; then
  say "RESULT: no malware signs. $NOTES item(s) to check (see above)."
  exit 3
fi
say "RESULT: all clean."
exit 0
