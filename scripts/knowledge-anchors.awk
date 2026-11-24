# Shared resolver for the `file:line` anchors in an OKF knowledge bundle.
# Used by check-knowledge.sh (MODE=gate) and knowledge-anchors.sh (MODE=review).
#
# Input: one `doc:docline:anchor` record per line on stdin (as `grep -rnoE` prints them),
# the repository's file list in FILES, the repository root in ROOT. In review mode, CHANGED
# holds the files a commit range touched; only anchors citing one of them are reported.
#
# Two rules below are here because getting them wrong produced wrong answers in review, twice.
# Do not "simplify" them away:
#
#  1. An anchor's path is resolved by SUFFIX OF THE WHOLE PATH, on a `/` boundary — never by
#     basename. This repository holds dozens of files named `definition.tsx`, `types.ts` and
#     `index.ts`; basename matching reads a line out of an unrelated file, which reports a
#     correct anchor as stale and a stale one as correct. The basename is used only as a bucket
#     key so the lookup stays fast; acceptance still requires the whole cited path to match.
#  2. Nothing here guesses. When several files match the cited path, or when the path is a bare
#     file name whose directory the surrounding sentence implies (`types.ts:390`), the gate stays
#     silent — a guess would fail honest anchors — and the review aid lists the case separately
#     for a human to read.
#
# Anchors are therefore checked by the gate only when the cited path carries at least one
# directory and resolves to exactly one file: a missing file or a line past the end of that file
# is a finding; everything else is a matter for the review aid.

function basename(p,   n, a) {
  n = split(p, a, "/");
  return a[n];
}

function dirname(p,   n) {
  n = length(p);
  while (n > 0 && substr(p, n, 1) != "/") n--;
  return n > 0 ? substr(p, 1, n - 1) : "";
}

# True when some directory in the repository ends with this directory chain (`/` boundary).
# Needed to tell two unresolvable anchors apart: `packages/sdk-ui/src/gone.ts` cites a known
# directory, so a missing file there is a real finding, while `M/member-filter-tile.tsx` uses a
# per-doc shorthand the doc's prose defines ("`M` is `components/member-filter-tile`"). Its root
# is unknown to this resolver, so it is a case for a human, not a gate finding (rule 2).
function dirKnown(d,   bucket, i, n, a, c) {
  if (d == "") return 0;
  bucket = DIRS[basename(d)];
  if (bucket == "") return 0;
  n = split(bucket, a, "\n");
  for (i = 1; i <= n; i++) {
    c = a[i];
    if (c == d || (length(c) > length(d) && substr(c, length(c) - length(d)) == "/" d)) return 1;
  }
  return 0;
}

# Files whose path ends with the cited path, on a `/` boundary (rule 1).
function resolve(cited,   bucket, i, n, a, hits, c) {
  bucket = INDEX[basename(cited)];
  if (bucket == "") return "";
  n = split(bucket, a, "\n");
  hits = "";
  for (i = 1; i <= n; i++) {
    c = a[i];
    if (c == cited || (length(c) > length(cited) && substr(c, length(c) - length(cited)) == "/" cited))
      hits = hits == "" ? c : hits "\n" c;
  }
  return hits;
}

function nlines(f,   path, line, n) {
  if (f in NL) return NL[f];
  path = ROOT "/" f;
  n = 0;
  while ((getline line < path) > 0) n++;
  close(path);
  NL[f] = n;
  return n;
}

BEGIN {
  while ((getline f < FILES) > 0) {
    b = basename(f);
    INDEX[b] = (b in INDEX) ? INDEX[b] "\n" f : f;
    for (d = dirname(f); d != ""; d = dirname(d)) {
      if (d in seendir) break;
      seendir[d] = 1;
      b = basename(d);
      DIRS[b] = (b in DIRS) ? DIRS[b] "\n" d : d;
    }
  }
  close(FILES);
  if (CHANGED != "") {
    while ((getline f < CHANGED) > 0)
      if (f != "") { changed[f] = 1; changedBase[basename(f)] = 1; }
    close(CHANGED);
  }
  findings = 0;
  reported = 0;
}

{
  # `doc:docline:path:start[-end]`
  split($0, rec, ":");
  doc = rec[1];
  docline = rec[2];
  path = rec[3];
  span = rec[4];
  if (path == "" || span == "") next;
  start = span;
  end = span;
  if (index(span, "-") > 0) {
    split(span, se, "-");
    start = se[1];
    end = se[2];
  }

  cited = path;
  sub(/^\.\//, "", cited);

  if (index(cited, "/") == 0) {
    # Rule 2: a bare file name names a file the sentence established, not one a tool can
    # identify. Never resolved here.
    # In review mode only the ones naming a changed file's name are worth a human's time; the
    # bundle holds a thousand of them.
    if (MODE == "review" && CHANGED != "" && !(cited in changedBase)) next;
    bare[++nbare] = doc ":" docline "  " path ":" span;
    next;
  }

  hits = resolve(cited);
  if (hits == "") {
    if (dirKnown(dirname(cited))) {
      if (MODE == "gate") {
        print "STALE ANCHOR (no such file): " doc ":" docline " cites " path ":" span;
        findings++;
      }
    } else if (MODE != "review" || CHANGED == "" || basename(cited) in changedBase) {
      unrooted[++nunrooted] = doc ":" docline "  " path ":" span;
    }
    next;
  }
  nhit = split(hits, h, "\n");
  if (nhit > 1) {
    # Rule 2 again: several files end with this path, so the cited one is not determined.
    if (MODE != "review" || CHANGED == "" || basename(cited) in changedBase)
      ambiguous[++namb] = doc ":" docline "  " path ":" span "  (" nhit " files match)";
    next;
  }
  target = h[1];
  n = nlines(target);
  # A span is valid only as 1 <= start <= end <= n: `20-5` in a 10-line file is out of bounds
  # at its start even though its end is inside the file.
  if (start + 0 < 1 || end + 0 < start + 0 || end + 0 > n) {
    if (MODE == "gate") {
      print "STALE ANCHOR (line outside file): " doc ":" docline " cites " path ":" span \
            " but " target " has " n " lines";
      findings++;
    }
    next;
  }

  if (MODE == "review") {
    if (CHANGED != "" && !(target in changed)) next;
    text = "";
    i = 0;
    while (i < start && (getline line < (ROOT "/" target)) > 0) { i++; text = line; }
    close(ROOT "/" target);
    gsub(/^[ \t]+|[ \t]+$/, "", text);
    if (text == "") text = "(blank line)";
    rows[++reported] = sprintf("%-52s %-56s | %s", doc ":" docline, path ":" span, substr(text, 1, 88));
  }
}

END {
  if (MODE == "review") {
    if (reported == 0) print "no knowledge anchor cites a changed file";
    else {
      print reported " anchor(s) in the bundle cite a file this range changed."
      print "Read each: does the source line still mean what the doc claims?\n"
      for (i = 1; i <= reported; i++) print rows[i];
    }
    if (namb > 0) {
      print "\n" namb " anchor(s) match several files — not resolvable here, read them by hand:";
      for (i = 1; i <= namb && i <= 40; i++) print "  " ambiguous[i];
    }
    if (nunrooted > 0) {
      print "\n" nunrooted " anchor(s) cite a path whose first segment is a per-doc shorthand"
      print "(the doc's prose defines it, e.g. \"`M` is `components/member-filter-tile`\") — read"
      print "them by hand if they name a file you changed:";
      for (i = 1; i <= nunrooted && i <= 40; i++) print "  " unrooted[i];
      if (nunrooted > 40) print "  … " (nunrooted - 40) " more";
    }
    if (nbare > 0) {
      print "\n" nbare " anchor(s) cite a bare file name whose directory the sentence implies —"
      print "not resolvable here (this repository has dozens of each name); read the ones naming"
      print "a file you changed:";
      for (i = 1; i <= nbare && i <= 40; i++) print "  " bare[i];
      if (nbare > 40) print "  … " (nbare - 40) " more";
    }
  }
  exit findings > 0 ? 1 : 0;
}
