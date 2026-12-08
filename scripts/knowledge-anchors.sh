#!/usr/bin/env bash
# Review aid: for every `path#Identifier` anchor in the knowledge bundle that cites a file this
# branch changed, print the code where that identifier now first occurs, so a human can judge
# whether the doc still holds.
#
#   scripts/knowledge-anchors.sh [base-ref]        # default base: origin/master
#   yarn docs:anchors [base-ref]
#
# Why it exists: check-knowledge.sh fails only on the mechanical half (a cited file that does not
# exist, an identifier the file no longer contains). An identifier that still exists but no
# longer does what the doc says reads as correct to every check we have. The set worth reading is "anchors citing a changed file", NOT "anchors
# inside a changed doc" — those are different sets, and the gap between them is where the misses
# happened.
#
# It is a prompt, not a gate: it always exits 0. The resolution rules (path-suffix matching, and
# never guessing) live in scripts/knowledge-anchors.mjs with the reasons they are what they are.
set -uo pipefail

BASE_REF="${1:-origin/master}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE_DIR="${BUNDLE_DIR:-knowledge}"
cd "$ROOT" || exit 0

changed_list=$(mktemp)
trap 'rm -f "$changed_list"' EXIT

# Anchors are read against the working tree, so the changed set is the one this branch adds to
# the base ref PLUS whatever is still uncommitted — the aid is meant to be run before committing,
# and a diff against HEAD alone would report nothing for an edit still in the working tree. The
# bundle's own files are excluded: a doc citing itself is not the question.
{
  git diff --name-only "$BASE_REF"...HEAD -- . 2>/dev/null || true
  git diff --name-only HEAD -- . 2>/dev/null || true
  git ls-files --others --exclude-standard -- . 2>/dev/null || true
} | grep -v "^${BUNDLE_DIR}/" | sort -u >"$changed_list" || true
if [ ! -s "$changed_list" ]; then
  echo "no non-bundle files changed since $BASE_REF (committed or in the working tree)"
  exit 0
fi
echo "$(wc -l <"$changed_list" | tr -d ' ') file(s) changed since $BASE_REF (working tree included)"

node "$ROOT/scripts/knowledge-anchors.mjs" review "$ROOT/$BUNDLE_DIR" "$changed_list"
exit 0
