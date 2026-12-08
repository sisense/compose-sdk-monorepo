#!/usr/bin/env bash
# Structural conformance checks for an OKF knowledge bundle.
# Usage: check-knowledge.sh [bundle-dir]   (default: $BUNDLE_DIR or docs/knowledge)
# Exit 1 on any finding. Needs only find/grep/sed.
set -u
# The anchor resolver sits beside this script; found before the cd below, wherever the bundle is.
RESOLVER="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/knowledge-anchors.mjs"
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

# 5. Every source anchor names an identifier the cited file still contains.
# The bundle cites source as `path/file.ts#Identifier` (a bare `#Identifier` continues the last
# cited path). Line numbers used to be the anchor, and every edit above a cited line moved them,
# so two MRs in one area conflicted in knowledge/ even when their code did not; a `file:line`
# anchor is therefore a finding too. The resolver (scripts/knowledge-anchors.mjs) carries the
# reasons it never guesses which of several same-named files is meant. `yarn docs:anchors` is
# the review aid that prints the code each anchor citing a changed file now points at.
# The resolver is found beside this script and finds the repository root itself, so a nested
# bundle (`docs/knowledge`) is checked too; a missing resolver is a failure, never a skip.
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || ROOT=""
[ -n "$ROOT" ] || ROOT="$(cd .. && pwd)"
if [ -f "$RESOLVER" ]; then
  out=$(node "$RESOLVER" gate "$(pwd)") || fail=1
  [ -n "$out" ] && echo "$out"
else
  say "ERROR: anchor resolver not found: $RESOLVER"
fi

# 6. log.md is append-only: no line already on the target branch is removed or changed.
# .gitattributes merges log.md with git's `union` driver, which keeps both sides' lines; an
# edited entry then survives twice, once per wording. Correct a merged entry with a new **Fix**
# entry instead. The base is the MR's diff base in CI, else the merge base with
# $KNOWLEDGE_BASE_REF (default origin/master); without git or that ref the check is skipped.
# A log.md deleted from the working tree is still compared, so its removal fails the check.
if ! git -C "$ROOT" rev-parse --git-dir >/dev/null 2>&1; then
  echo "SKIPPED: log.md append-only check (not a git checkout)"
else
  log_path="$(pwd -P)/log.md"
  log_path="${log_path#"$(cd "$ROOT" && pwd -P)/"}"
  base="${CI_MERGE_REQUEST_DIFF_BASE_SHA:-}"
  [ -n "$base" ] || base=$(git -C "$ROOT" merge-base HEAD "${KNOWLEDGE_BASE_REF:-origin/master}" 2>/dev/null)
  if [ -z "$base" ] || ! git -C "$ROOT" cat-file -e "$base^{commit}" 2>/dev/null; then
    echo "SKIPPED: log.md append-only check (no base commit; fetch ${KNOWLEDGE_BASE_REF:-origin/master})"
  elif git -C "$ROOT" cat-file -e "$base:$log_path" 2>/dev/null; then
    removed=$(git -C "$ROOT" diff --unified=0 "$base" -- "$log_path" | grep -E '^-' | grep -vE '^--- ')
    if [ -n "$removed" ]; then
      say "LOG EDITED:          $log_path changes or removes entries already merged (append-only; add a **Fix** entry instead):"
      echo "$removed" | cut -c1-160
    fi
  fi
fi

if [ $fail -eq 0 ]; then echo "OK: $BUNDLE_DIR conforms ($(find . -name '*.md' ! -name index.md ! -name log.md | wc -l | tr -d ' ') concept docs)"; fi
exit $fail
