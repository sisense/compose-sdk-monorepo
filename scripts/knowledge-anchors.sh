#!/usr/bin/env bash
# Review aid: for every `file:line` anchor in the knowledge bundle that cites a file this branch
# changed, print what the cited line now says, so a human can judge whether the doc still holds.
#
#   scripts/knowledge-anchors.sh [base-ref]        # default base: origin/master
#   yarn docs:anchors [base-ref]
#
# Why it exists: check-knowledge.sh fails only on the mechanical half (a cited file that does not
# exist, a line past the end of one). An anchor that still points inside the file but at the
# wrong line reads as correct to every check we have, and in one epic the same anchor broke twice
# in consecutive rounds. The set worth reading is "anchors citing a changed file", NOT "anchors
# inside a changed doc" — those are different sets, and the gap between them is where the misses
# happened.
#
# It is a prompt, not a gate: it always exits 0. The resolution rules (path-suffix matching, and
# never guessing) live in scripts/knowledge-anchors.awk with the reasons they are what they are.
set -uo pipefail

BASE_REF="${1:-origin/master}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE_DIR="${BUNDLE_DIR:-knowledge}"
cd "$ROOT" || exit 0

changed_list=$(mktemp)
files_list=$(mktemp)
trap 'rm -f "$changed_list" "$files_list"' EXIT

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

# The inventory must match the changed set: it includes non-ignored untracked files, so an
# anchor written in the same change that adds its target resolves instead of being dropped.
git ls-files --cached --others --exclude-standard >"$files_list"

cd "$BUNDLE_DIR" || exit 0
grep -rnoE \
  '[A-Za-z0-9_][A-Za-z0-9_./-]*\.(ts|tsx|js|jsx|mjs|cjs|json|sh|scss|css|vue|yml|yaml|awk):[0-9]+(-[0-9]+)?' \
  --include='*.md' . |
  sed 's|^\./||' |
  awk -v MODE=review -v ROOT="$ROOT" -v FILES="$files_list" -v CHANGED="$changed_list" \
    -f "$ROOT/scripts/knowledge-anchors.awk"

# A bare `:NNN` continues the path of an earlier anchor in the same sentence; it is not resolvable
# on its own and is counted, not checked.
bare=$(grep -rhoE '`:[0-9]+' --include='*.md' . | wc -l | tr -d ' ')
[ "$bare" != "0" ] && printf '\n%s bare `:NNN` anchor(s) continue an earlier path in the same sentence and are NOT checked here.\n' "$bare"
exit 0
