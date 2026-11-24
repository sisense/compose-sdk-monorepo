#!/usr/bin/env bash
# Structural conformance checks for an OKF knowledge bundle.
# Usage: check-knowledge.sh [bundle-dir]   (default: $BUNDLE_DIR or docs/knowledge)
# Exit 1 on any finding. Needs only find/grep/sed.
set -u
BUNDLE_DIR="${1:-${BUNDLE_DIR:-knowledge}}"
cd "$BUNDLE_DIR" 2>/dev/null || { echo "ERROR: bundle dir not found: $BUNDLE_DIR"; exit 1; }
fail=0
say() { echo "$1"; fail=1; }

# 1. Every non-reserved .md has frontmatter with a non-empty `type`.
while IFS= read -r f; do
  [ "$(head -1 "$f")" = "---" ] || say "NO FRONTMATTER:      $f"
  awk 'NR==1{next} /^---$/{exit} {print}' "$f" | grep -q '^type:[[:space:]]*[^[:space:]]' || say "MISSING/EMPTY type:  $f"
done < <(find . -name '*.md' ! -name 'index.md' ! -name 'log.md')

# 2. Reserved files carry no frontmatter (root index.md excepted, which must declare okf_version).
while IFS= read -r f; do
  if [ "$f" = "./index.md" ]; then
    grep -q '^okf_version:' "$f" || say "ROOT index.md lacks okf_version"
    continue
  fi
  [ "$(head -1 "$f")" = "---" ] && say "UNEXPECTED FRONTMATTER: $f"
done < <(find . \( -name index.md -o -name log.md \))

# 3. Every internal .md link resolves; no bundle-absolute links.
while IFS= read -r f; do
  d=$(dirname "$f")
  grep -oE '\]\([^)]+\.md([#?][^)]*)?\)' "$f" | sed -E 's/\]\(([^)]+)\)/\1/' | while read -r l; do
    l="${l%%#*}"; l="${l%%\?*}"
    case "$l" in
      http*) continue ;;
      /*) echo "BUNDLE-ABSOLUTE LINK (renders broken): $f -> $l"; t=".${l}" ;;
      *) t="${d}/${l}" ;;
    esac
    [ -f "$t" ] || echo "BROKEN LINK:         $f -> $l"
  done
done < <(find . -name '*.md') | { out=$(cat); if [ -n "$out" ]; then echo "$out"; exit 1; fi; } || fail=1

# 4. Every concept doc is registered in its ENCLOSING index.md (the maintenance rule's
# "register it in the enclosing index.md") — links are resolved relative to that index
# (fragments/queries stripped) and compared as normalized paths, so a same-named doc
# elsewhere or a link from another directory's index cannot cross-register, while
# `doc.md#section` links count. Bundle-absolute links are already flagged by check 3.
while IFS= read -r f; do
  d=$(dirname "$f")
  idx="$d/index.md"
  [ -f "$idx" ] || { say "NO INDEX:            $d/ (holds concept docs but no index.md)"; continue; }
  abs="$(cd "$d" && pwd)/$(basename "$f")"
  found=0
  while IFS= read -r l; do
    l="${l%%#*}"; l="${l%%\?*}"
    case "$l" in (http*|/*) continue ;; esac
    ld=$(cd "$d/$(dirname "$l")" 2>/dev/null && pwd) || continue
    [ "$ld/$(basename "$l")" = "$abs" ] && { found=1; break; }
  done < <(grep -oE '\]\([^)]+\.md([#?][^)]*)?\)' "$idx" | sed -E 's/\]\(([^)]+)\)/\1/')
  [ "$found" -eq 1 ] || say "UNREGISTERED:        $f (not linked from $idx)"
done < <(find . -name '*.md' ! -name 'index.md' ! -name 'log.md')

# 5. Every qualified `file:line` anchor points inside a file that exists, at a line that exists.
# The bundle cites source by line and nothing checked the lines: a stale anchor is a review
# defect by our own rule, yet it passed CI until a reviewer happened to open the file.
# Only anchors whose cited path carries at least one directory, ends in one of the extensions the
# grep below lists, and resolves to exactly one file are checked — the resolver
# (scripts/knowledge-anchors.awk) carries the reasons it never guesses. `yarn docs:anchors` is the review aid that prints what each anchor citing a changed
# file now points at; this gate catches only the mechanical half (missing file, line past end).
# The repository root is found independently of where the bundle sits: a nested bundle
# (`docs/knowledge`) would otherwise set ROOT to `docs` and silently skip this check.
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || ROOT=""
[ -n "$ROOT" ] || ROOT="$(cd .. && pwd)"
RESOLVER="$ROOT/scripts/knowledge-anchors.awk"
if [ -f "$RESOLVER" ]; then
  files_list=$(mktemp)
  git -C "$ROOT" ls-files --cached --others --exclude-standard >"$files_list" 2>/dev/null ||
    (cd "$ROOT" && find . -type f ! -path '*/node_modules/*' ! -path '*/dist/*' |
      sed 's|^\./||' >"$files_list")
  out=$(grep -rnoE \
    '[A-Za-z0-9_][A-Za-z0-9_./-]*\.(ts|tsx|js|jsx|mjs|cjs|json|sh|scss|css|vue|yml|yaml|awk):[0-9]+(-[0-9]+)?' \
    --include='*.md' . |
    sed 's|^\./||' |
    awk -v MODE=gate -v ROOT="$ROOT" -v FILES="$files_list" -f "$RESOLVER") || fail=1
  [ -n "$out" ] && echo "$out"
  rm -f "$files_list"
fi

if [ $fail -eq 0 ]; then echo "OK: $BUNDLE_DIR conforms ($(find . -name '*.md' ! -name index.md ! -name log.md | wc -l | tr -d ' ') concept docs)"; fi
exit $fail
