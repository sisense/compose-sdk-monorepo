#!/usr/bin/env node
// Source anchors in the OKF knowledge bundle: one resolver for the gate, the review aid and the
// one-off migration away from line numbers.
//
//   node scripts/knowledge-anchors.mjs gate    [bundle-dir]            # used by check-knowledge.sh
//   node scripts/knowledge-anchors.mjs review  [bundle-dir] <changed>  # used by knowledge-anchors.sh
//   node scripts/knowledge-anchors.mjs migrate [bundle-dir]            # rewrites `file:line` anchors
//
// The bundle cites source by SYMBOL, not by line: `path/to/file.tsx#Identifier`, and a bare
// `#Identifier` continues the file cited last on the same line (or on the line above, in the same
// paragraph or table). A line number moved every time someone edited the cited file above it, so
// every MR in an area rewrote the same anchor lines and any two of them conflicted in knowledge/
// even when their code did not. An identifier moves only when it is renamed.
//
// Two rules below are here because getting them wrong produced wrong answers in review. Do not
// "simplify" them away:
//
//  1. A cited path is resolved by SUFFIX OF THE WHOLE PATH, on a `/` boundary, never by basename.
//     This repository holds dozens of files named `definition.tsx`, `types.ts` and `index.ts`.
//     When several files match, the doc's `resource` directory narrows the set; a bare file name
//     or a per-doc shorthand (`M/member-filter-tile.tsx`) resolves only through it.
//  2. Nothing here guesses. A path still matching several files, or none under a directory the
//     repository does not have, is left alone by the gate and listed by the review aid.
//
// The gate fails on: a qualified path whose directory exists but whose file does not; an
// identifier that does not occur (as a whole word) in the file it resolves to; and any
// `file:line` anchor, the format this replaced. log.md is history and is never checked or
// rewritten (it is append-only, see check-knowledge.sh).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const EXT = 'ts|tsx|js|jsx|mjs|cjs|json|sh|scss|css|vue|yml|yaml|awk';
const IDENT = '[A-Za-z_$][\\w$-]*';
const PATH = `[A-Za-z0-9_][A-Za-z0-9_./-]*\\.(?:${EXT})`;
// Control characters fencing a continuation that `migrate` wrote, never present in a document.
const WRITTEN_OPEN = '\u0001';
const WRITTEN_CLOSE = '\u0002';

const [mode = 'gate', bundleArg, changedArg] = process.argv.slice(2);
// A bundle path is taken relative to where the caller stands; the default is the root's bundle.
// The repository root is the bundle's checkout, or without git the nearest directory above the
// bundle that declares workspaces, else holds a package.json (a nested `docs/knowledge` bundle or
// a bundle inside a workspace package included), else its parent.
const BUNDLE = bundleArg
  ? resolve(bundleArg)
  : join(gitOr(['rev-parse', '--show-toplevel'], process.cwd(), process.cwd()).trim(), 'knowledge');
if (!existsSync(BUNDLE)) {
  console.log(`ERROR: bundle dir not found: ${bundleArg}`);
  process.exit(1);
}
const ROOT =
  gitOr(['rev-parse', '--show-toplevel'], null, BUNDLE)?.trim() ?? rootWithoutGit(BUNDLE);

/** The directories above `dir`, nearest first. */
function ancestorsOf(dir) {
  const up = resolve(dir, '..');
  return up === dir ? [] : [up, ...ancestorsOf(up)];
}

/** The parsed package.json of `dir`, or null when it has none or it is not JSON. */
function readPackageJson(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * The root of a tree that is not a git checkout: the nearest directory above the bundle whose
 * package.json declares `workspaces` (so a bundle inside a workspace package still sees its
 * sibling packages), else the nearest one with any package.json, else the bundle's parent.
 */
function rootWithoutGit(bundle) {
  const packages = ancestorsOf(bundle)
    .map((dir) => ({ dir, pkg: readPackageJson(dir) }))
    .filter(({ pkg }) => pkg);
  return (packages.find(({ pkg }) => pkg.workspaces) ?? packages[0])?.dir ?? resolve(bundle, '..');
}

/** git output, run from the repository root, or `fallback` when git fails (no checkout, no ref). */
function gitOr(args, fallback, cwd = ROOT) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------------------------
// Repository inventory and path resolution (rule 1)

const FILES = (
  gitOr(['ls-files', '--cached', '--others', '--exclude-standard'], null)?.split('\n') ?? walk(ROOT)
).filter(Boolean);
if (!FILES.length) {
  console.log(`ERROR: no files found under ${ROOT}; cannot resolve anchors`);
  process.exit(1);
}

/** Every file under `dir`, relative to ROOT, for a tree that is not a git checkout. */
function walk(dir) {
  const SKIP = new Set(['.git', 'node_modules', 'dist', 'coverage', '.nx', '.yarn']);
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP.has(e.name)) return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [relative(ROOT, p)];
  });
}
const byBase = new Map();
const dirs = new Set();
for (const f of FILES) {
  const b = f.slice(f.lastIndexOf('/') + 1);
  if (!byBase.has(b)) byBase.set(b, []);
  byBase.get(b).push(f);
  for (let d = dirOf(f); d && !dirs.has(d); d = dirOf(d)) dirs.add(d);
}

function dirOf(p) {
  const i = p.lastIndexOf('/');
  return i < 0 ? '' : p.slice(0, i);
}

const endsWithPath = (full, tail) => full === tail || full.endsWith('/' + tail);

function suffixHits(cited) {
  const b = cited.slice(cited.lastIndexOf('/') + 1);
  return (byBase.get(b) ?? []).filter((f) => endsWithPath(f, cited));
}

const dirKnown = (d) => d !== '' && [...dirs].some((x) => endsWithPath(x, d));

/** @returns {{file?: string, missing?: boolean, ambiguous?: number, candidates?: string[]}} */
function resolvePath(cited, resources) {
  cited = cited.replace(/^\.\//, '');
  let hits = suffixHits(cited);
  // A path written from the repository root names that file, however many others end with it.
  if (hits.includes(cited)) return { file: cited };
  if (hits.length > 1 && resources.length) {
    const scoped = hits.filter((f) => resources.some((r) => f === r || f.startsWith(r + '/')));
    if (scoped.length) hits = scoped;
  }
  if (hits.length > 1 && resources.length) {
    // Same package as the doc's resource (`packages/sdk-ui/...`) before any other package.
    const segs = resources[0].split('/');
    if (segs.length >= 2) {
      const pkg = segs.slice(0, 2).join('/') + '/';
      const inPkg = hits.filter((f) => f.startsWith(pkg));
      if (inPkg.length) hits = inPkg;
    }
  }
  if (hits.length === 1) return { file: hits[0] };
  if (hits.length > 1) return { ambiguous: hits.length, candidates: hits };
  // A per-doc shorthand root (`F/components/x.tsx`, where the prose defines `F`): a first
  // segment no directory in the repository is named, dropped.
  const segs = cited.split('/');
  if (segs.length > 2 && ![...dirs].some((d) => d === segs[0] || d.endsWith('/' + segs[0]))) {
    const r = resolvePath(segs.slice(1).join('/'), resources);
    if (r.file || r.candidates) return r;
  }
  // A path whose directory the repository has names a file there or nowhere: never look for its
  // file name elsewhere.
  if (cited.includes('/') && dirKnown(dirOf(cited))) return { missing: true };
  // A per-doc shorthand (`M/x.tsx`) or a path relative to the doc's resource directory.
  for (const r of resources) {
    const parts = cited.split('/');
    for (let i = 0; i < parts.length; i++) {
      const tail = parts.slice(i).join('/');
      const scoped = suffixHits(tail).filter((f) => f.startsWith(r + '/'));
      if (scoped.length === 1) return { file: scoped[0] };
      if (scoped.length > 1) break;
    }
  }
  return {};
}

const fileCache = new Map();
function readRepoFile(f) {
  if (!fileCache.has(f)) {
    const p = join(ROOT, f);
    fileCache.set(f, existsSync(p) ? readFileSync(p, 'utf8') : null);
  }
  return fileCache.get(f);
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function identRe(ident) {
  const edge = ident.includes('-') ? '[\\w$-]' : '[\\w$]';
  return new RegExp(`(?<!${edge})${escapeRe(ident)}(?!${edge})`);
}

/** 1-based line where the identifier first occurs as a whole word, or 0. */
function findIdent(text, ident) {
  const m = identRe(ident).exec(text);
  return m ? text.slice(0, m.index).split('\n').length : 0;
}

// ---------------------------------------------------------------------------------------------
// Bundle scanning

function listDocs(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...listDocs(p));
    else if (e.endsWith('.md') && e !== 'log.md') out.push(p);
  }
  return out.sort();
}

function resourcesOf(text) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!fm) return [];
  const m = /^resource:\s*(.+)$/m.exec(fm[1]);
  if (!m) return [];
  return m[1]
    .split(/[,\s]+/)
    .map((r) => r.replace(/^['"`]|['"`]$/g, '').replace(/\/+$/, ''))
    .filter(Boolean);
}

// Tokens on one doc line, in order:
//   lineRef   `path.ext:12` / `path.ext:12-14` anywhere (the retired format)
//   contLine  `:12`, `name:12`, `name :12` as a whole code span, or `, :12` / `(:12` in prose
//   symRef    `path.ext#Ident`
//   contSym   `#Ident` as a whole code span
//   fileRef   a code span that is just a path (sets the current file for continuations)
// A code span `#c0ffee` that is a hex colour with a digit in it is a colour, not an anchor; any
// other bare `#name` is an anchor, hex letters included (`#add`, `#fade`). A colour of letters
// alone is written quoted, as in its source (`'#dadada'`). The migration writes a name the gate
// would skip with its path.
const HEX_LIKE = /^(?=[^\d]*\d)[0-9a-fA-F]{3,8}$/;
const TOKEN = new RegExp(
  [
    `(?<lineRef>(?<lrPath>${PATH}):(?<lrStart>\\d+)(?:-(?<lrEnd>\\d+))?)`,
    `(?<symRef>(?<srPath>${PATH})#(?<srIdent>${IDENT}))`,
    `(?<contLine>\`(?:(?<clName>(?![A-Za-z0-9_./-]*\\.(?:${EXT}) ?:)[A-Za-z_$][\\w$.]*) ?)?:(?<clStart>\\d+)(?:-(?<clEnd>\\d+))?\`|(?<=, |\\(|; ):(?<cpStart>\\d+)(?:-(?<cpEnd>\\d+))?(?![\\w:]))`,
    `(?<contSym>\`#(?!(?=[a-fA-F]*\\d)[0-9a-fA-F]{3,8}\`)(?<csIdent>${IDENT})\`)`,
    `(?<fileRef>\`(?<frPath>${PATH})\`)`,
  ].join('|'),
  'g',
);

function* tokens(line) {
  for (const m of line.matchAll(TOKEN)) yield m;
}

// ---------------------------------------------------------------------------------------------
// Reading identifiers out of source lines

const KEYWORDS = new Set(
  (
    'abstract any as async await boolean break case catch class const constructor continue ' +
    'declare default delete do else enum export extends false finally for from function get if ' +
    'implements import in infer instanceof interface is keyof let module namespace never new null ' +
    'number object of private protected public readonly require return set static string super ' +
    'switch symbol this throw true try type typeof undefined unique unknown var void while with ' +
    'yield props children React useMemo useCallback useEffect useState useRef'
  ).split(' '),
);

const DECL = new RegExp(
  `^\\s*(?:export\\s+)?(?:default\\s+)?(?:declare\\s+)?(?:abstract\\s+)?(?:async\\s+)?` +
    `(?:function\\*?|const|let|var|class|interface|type|enum|namespace)\\s+([A-Za-z_$][\\w$]*)`,
);
const MEMBER =
  /^\s*(?:(?:public|private|protected|static|readonly|async|get|set|override)\s+)*['"]?([A-Za-z_$][\w$-]*)['"]?\??\s*[(:=<]/;
const YAML_KEY = /^\s*-?\s*([A-Za-z_$][\w$.-]*):/;

const histCache = new Map();
function fileAt(commit, f) {
  const k = `${commit}:${f}`;
  if (!histCache.has(k)) histCache.set(k, commit ? gitOr(['show', k], null) : null);
  return histCache.get(k);
}

function countIn(src, ident) {
  const re = new RegExp(identRe(ident).source, 'g');
  return (src.match(re) ?? []).length;
}

function codeOf(line) {
  // The line without string literals and trailing comments: words in them are not anchors.
  return line.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""').replace(/\/\/.*$|\/\*.*?\*\//g, '');
}

function pickIdent(srcLines, start, hint, current) {
  const ok = (id) => id && id.length > 1 && !KEYWORDS.has(id) && findIdent(current, id) > 0;
  const rare = (id) => countIn(current, id) <= 3;
  const isComment = (s) => /^\s*(\/\/|\/\*|\*|@\w|$)/.test(s);
  // The doc's own name for the thing, when the source has it at or just around the cited line.
  if (hint) {
    const name = hint.split('.').pop();
    for (let l = Math.max(1, start - 2); l <= start + 6 && l <= srcLines.length; l++)
      if (identRe(name).test(srcLines[l - 1]) && ok(name)) return name;
  }
  // The first code line at or after the cited one (an anchor on a TSDoc block or a decorator
  // means the declaration under it).
  let l = start;
  while (l <= srcLines.length && l < start + 25 && isComment(srcLines[l - 1])) l++;
  const s = l <= srcLines.length ? srcLines[l - 1] : '';
  const code = codeOf(s);
  // 0. A re-export or import names a module: cite it by its file name.
  const from = /(?:\bfrom\s+|^\s*import\s+)['"]([^'"]+)['"]/.exec(s);
  if (from && /^\s*(export|import|})/.test(s)) {
    const mod = from[1]
      .split('/')
      .pop()
      .replace(/\.[cm]?[jt]sx?$/, '');
    if (/^[A-Za-z_$][\w$-]*$/.test(mod) && findIdent(current, mod)) return mod;
  }
  // 1. A declaration on that line.
  let m = DECL.exec(code);
  if (m && ok(m[1])) return m[1];
  // 2. A member, method or key declared there, when the name is distinctive in the file.
  m = MEMBER.exec(code) ?? YAML_KEY.exec(code);
  if (m && ok(m[1]) && rare(m[1]) && !/^\s*(if|for|while|switch|return|case)\b/.test(code))
    return m[1];
  // 3. The declaration enclosing the line: a statement inside a function is found from there.
  // Only a line indented less than the cited one encloses it; a `const result` two lines up
  // at the same depth is a sibling, not the thing the doc describes.
  const indent = (x) => /^\s*/.exec(x)[0].replace(/\t/g, '  ').length;
  let depth = code.trim() ? indent(s) : Infinity;
  for (let k = Math.min(l, srcLines.length) - 1; k >= 1 && k >= start - 400; k--) {
    const line = srcLines[k - 1];
    if (!line.trim() || isComment(line) || indent(line) >= depth || /^\s*[})\]]/.test(line))
      continue;
    const d = DECL.exec(codeOf(line)) ?? (indent(line) > 0 ? MEMBER.exec(codeOf(line)) : null);
    if (d && ok(d[1]) && !/^\s*(if|for|while|switch|return|case|else)\b/.test(line)) return d[1];
    depth = indent(line);
  }
  // 4. An identifier used only once or twice in the file, from code on the line.
  const ids = [...new Set(code.match(/[A-Za-z_$][\w$]*/g) ?? [])].filter(
    (x) => x.length > 2 && ok(x) && rare(x),
  );
  if (ids.length) return ids.sort((a, b) => countIn(current, a) - countIn(current, b))[0];
  return null;
}

// ---------------------------------------------------------------------------------------------
// gate / review

function checkBundle(changed) {
  const findings = [];
  const review = [];
  const unresolved = [];
  for (const docPath of listDocs(BUNDLE)) {
    const doc = relative(BUNDLE, docPath);
    const text = readFileSync(docPath, 'utf8');
    const resources = resourcesOf(text);
    let current = null; // { file } of the last cited path, for continuations
    text.split('\n').forEach((line, i) => {
      const at = `${doc}:${i + 1}`;
      if (/^#{1,6} /.test(line)) current = null;
      for (const m of tokens(line)) {
        const g = m.groups;
        if (g.lineRef || g.contLine || /^L\d+$/.test(g.srIdent ?? g.csIdent ?? '')) {
          findings.push(
            `LINE ANCHOR:         ${at} cites ${m[0].replace(
              /`/g,
              '',
            )} — cite a symbol instead (path/file.ts#Identifier)`,
          );
          continue;
        }
        if (g.fileRef) {
          current = { ...resolvePath(g.frPath, resources), cited: g.frPath };
          continue;
        }
        let r;
        let ident;
        let shown;
        if (g.symRef) {
          r = resolvePath(g.srPath, resources);
          current = { ...r, cited: g.srPath };
          ident = g.srIdent;
          shown = `${g.srPath}#${ident}`;
          if (r.missing) {
            findings.push(`STALE ANCHOR (no such file): ${at} cites ${shown}`);
            continue;
          }
        } else {
          r = current ?? {};
          ident = g.csIdent;
          shown = `#${ident}`;
          if (r.missing) {
            findings.push(`STALE ANCHOR (no such file): ${at} cites ${shown} after ${r.cited}`);
            continue;
          }
        }
        if (!r.file && r.candidates) {
          const holders = r.candidates.filter((f) => findIdent(readRepoFile(f) ?? '', ident));
          if (!holders.length) {
            findings.push(
              `STALE ANCHOR (no such identifier): ${at} cites ${shown} but none of the ${r.candidates.length} files it may mean contains it`,
            );
            continue;
          }
          // One file holding the identifier is the one meant; with several, list it for review.
          if (holders.length > 1) {
            if (changed && holders.some((f) => changed.has(f)))
              unresolved.push(
                `${at}  ${shown}  (${holders.length} files match: ${holders.join(', ')})`,
              );
            continue;
          }
          r = { file: holders[0] };
          // The identifier picked the file; later continuations read that file, not every candidate.
          current = r;
        }
        if (!r.file) {
          unresolved.push(`${at}  ${shown}${r.ambiguous ? `  (${r.ambiguous} files match)` : ''}`);
          continue;
        }
        const src = readRepoFile(r.file);
        const ln = src == null ? 0 : findIdent(src, ident);
        if (!ln) {
          findings.push(
            `STALE ANCHOR (no such identifier): ${at} cites ${shown} but ${r.file} does not contain it`,
          );
          continue;
        }
        if (changed && changed.has(r.file)) {
          // Show the declaration when the file has one, else the first use.
          const lines = src.split('\n');
          const decl = lines.find((l) =>
            [DECL, MEMBER].some((re) => re.exec(codeOf(l))?.[1] === ident),
          );
          const code = (decl ?? lines[ln - 1]).trim().slice(0, 88);
          review.push(
            `${at.padEnd(52)} ${`${r.file.split('/').pop()}#${ident}`.padEnd(56)} | ${code}`,
          );
        }
      }
    });
  }
  return { findings, review, unresolved };
}

if (mode === 'gate') {
  const { findings } = checkBundle(null);
  for (const f of findings) console.log(f);
  process.exit(findings.length ? 1 : 0);
}

if (mode === 'review') {
  const changed = new Set(
    (changedArg ? readFileSync(changedArg, 'utf8') : '').split('\n').filter(Boolean),
  );
  const { findings, review, unresolved } = checkBundle(changed);
  if (!review.length) console.log('no knowledge anchor cites a changed file');
  else {
    console.log(`${review.length} anchor(s) in the bundle cite a file this range changed.`);
    console.log('Read each: does the code at that symbol still mean what the doc claims?\n');
    for (const r of review) console.log(r);
  }
  if (findings.length) {
    console.log(`\n${findings.length} gate finding(s) (yarn docs:check fails on these):`);
    for (const f of findings.slice(0, 40)) console.log('  ' + f);
  }
  // An entry names its candidate files (or a qualified path), so a bare continuation counts too.
  const mine = unresolved.filter((u) => [...changed].some((c) => u.includes(c.split('/').pop())));
  if (mine.length) {
    console.log(
      `\n${mine.length} anchor(s) naming a changed file's name do not resolve to one file — read them by hand:`,
    );
    for (const u of mine.slice(0, 40)) console.log('  ' + u);
  }
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------
// migrate: `file:line` -> `file#Identifier`
//
// The identifier is read from the cited file as it was when the doc was last committed (the
// anchor was written against that version), then confirmed against the working tree.
// Preference: the name the doc itself writes just before the anchor, if it occurs at or near the
// cited line; else the name a declaration on that line introduces; else the rarest identifier on
// the line. Anything not resolvable is left as it is and reported.

if (mode === 'migrate') {
  let converted = 0;
  const left = [];
  const pathTokens = (line) =>
    [...line.matchAll(TOKEN)]
      .map((m) => m.groups.lrPath ?? m.groups.srPath ?? m.groups.frPath)
      .filter(Boolean);
  for (const docPath of listDocs(BUNDLE)) {
    const doc = relative(BUNDLE, docPath);
    const relDoc = relative(ROOT, docPath);
    const text = readFileSync(docPath, 'utf8');
    const resources = resourcesOf(text);
    const commit = gitOr(['log', '-1', '--format=%H', '--', relDoc], '').trim();
    const lines = text.split('\n');
    const resourceFiles = resources.filter((r) => FILES.includes(r));
    const src = (f) => (fileAt(commit, f) ?? readRepoFile(f) ?? '').split('\n');
    const hasNear = (f, name, start) => {
      const re = identRe(name);
      return src(f)
        .slice(Math.max(0, start - 3), start + 6)
        .some((l) => re.test(l));
    };
    // The context the GATE will use for a bare `#Identifier`: the last path cited before it on
    // the line or above it, reset at headings. Migration tracks it to know when a continuation
    // must be written with its path instead.
    let gateCurrent = null;
    let lastFile = null;
    let sectionFiles = [];
    const out = lines.map((line, i) => {
      if (/^#{1,6} /.test(line)) (gateCurrent = null), (sectionFiles = []);
      for (const p of pathTokens(line)) {
        const r = resolvePath(p, resources);
        for (const f of r.file ? [r.file] : r.candidates ?? [])
          if (!sectionFiles.includes(f)) sectionFiles.push(f);
      }
      // Files the row or paragraph names anywhere, for anchors whose file is named after them.
      const nearby = [
        ...pathTokens(line),
        ...pathTokens(lines[i - 1] ?? ''),
        ...pathTokens(lines[i - 2] ?? ''),
      ]
        .map((p) => resolvePath(p, resources))
        .flatMap((r) => (r.file ? [r.file] : r.candidates ?? []));
      let result = '';
      let last = 0;
      let wroteAnyAnchor = false;
      for (const m of tokens(line)) {
        const g = m.groups;
        result += line.slice(last, m.index);
        last = m.index + m[0].length;
        if (g.fileRef || g.symRef) {
          gateCurrent = resolvePath(g.frPath ?? g.srPath, resources);
          if (gateCurrent.file) lastFile = gateCurrent.file;
          result += m[0];
          continue;
        }
        if (g.contSym) {
          result += m[0];
          continue;
        }
        const before = line.slice(0, m.index);
        const hm = /`([A-Za-z_$][\w$.]*)(?:\([^`]*\))?`[^`]{0,6}$/.exec(before);
        const hint = (g.clName ?? (hm ? hm[1] : null))?.split('.').pop() ?? null;
        const start = +(g.lrStart ?? g.clStart ?? g.cpStart);
        const keep = (why) => {
          left.push(`${doc}:${i + 1}  ${m[0]}  (${why})`);
          result += m[0];
        };
        // Candidate files, most specific first.
        let cands;
        if (g.lineRef) {
          const r = resolvePath(g.lrPath, resources);
          cands = r.file ? [r.file] : r.candidates ?? [];
        } else {
          const ctx = gateCurrent?.file ? [gateCurrent.file] : gateCurrent?.candidates ?? [];
          cands = [
            ...new Set([...ctx, ...nearby, ...(lastFile ? [lastFile] : []), ...resourceFiles]),
          ];
        }
        if (!cands.length) {
          keep('no file');
          continue;
        }
        let file = null;
        let ident = null;
        if (hint) {
          // The doc's own name for the thing, found at the cited line: the strongest evidence.
          const hits = cands.filter(
            (f) => hasNear(f, hint, start) && findIdent(readRepoFile(f) ?? '', hint),
          );
          if (hits.length >= 1 && (g.lineRef || hits[0] === cands[0] || hits.length === 1)) {
            file = hits[0];
            ident = hint;
          }
        }
        if (!file && hint) {
          // The line moved since the anchor was written, but the doc's name is still in one file.
          const named = cands.filter((f) => findIdent(readRepoFile(f) ?? '', hint));
          if (named.length === 1 || (named.length && named[0] === cands[0])) {
            file = named[0];
            ident = hint;
          }
        }
        if (!file && g.lineRef && cands.length > 1) {
          // Migration only: of several same-named files, the ones long enough to hold the cited
          // line, then the one nearest the repository root (`src/public-api/public.ts` over
          // `src/modules/query/public-api/public.ts`), when that is strictly nearest.
          const end = +(g.lrEnd ?? g.lrStart);
          const long = cands.filter((f) => src(f).length >= end);
          const depth = (f) => f.split('/').length;
          const ranked = (long.length ? long : cands).slice().sort((a, b) => depth(a) - depth(b));
          if (ranked.length === 1 || depth(ranked[0]) < depth(ranked[1])) cands = [ranked[0]];
        }
        if (!file) {
          // No usable name: only a determined file is read, never one of several.
          const determined = g.lineRef
            ? cands.length === 1
              ? cands[0]
              : null
            : gateCurrent?.file ?? (cands.length === 1 ? cands[0] : null);
          if (
            !determined ||
            !pickIdent(src(determined), start, null, readRepoFile(determined) ?? '')
          ) {
            // Last resort: of the files this paragraph cites, the one whose line N lies in a
            // symbol the doc line itself names.
            const docLine = line + ' ' + (lines[i - 1] ?? '');
            const named = cands
              .map((f) => [
                f,
                readRepoFile(f) == null ? null : pickIdent(src(f), start, null, readRepoFile(f)),
              ])
              .filter(([, id]) => id && identRe(id).test(docLine));
            if (named.length === 1) {
              [file, ident] = named[0];
            } else if (
              (() => {
                // The names the doc sentence itself writes in code spans, found at line N of one
                // of the files this section cites: that file, and the rarest such name in it.
                const words = [
                  ...new Set(
                    (line.match(/`[^`]+`/g) ?? []).flatMap(
                      (c) => c.match(/[A-Za-z_$][\w$]{2,}/g) ?? [],
                    ),
                  ),
                ].filter((w) => !KEYWORDS.has(w));
                const end = +(g.lrEnd ?? g.clEnd ?? g.cpEnd ?? start);
                const scored = [...new Set(g.lineRef ? cands : [...cands, ...sectionFiles])]
                  .map((f) => {
                    const near = src(f)
                      .slice(Math.max(0, start - 3), Math.max(end, start) + 2)
                      .join('\n');
                    const now = readRepoFile(f) ?? '';
                    const hit = words.filter((w) => identRe(w).test(near) && findIdent(now, w));
                    return { f, hit, now };
                  })
                  .filter((x) => x.hit.length)
                  .sort((a, b) => b.hit.length - a.hit.length);
                if (!scored.length || (scored[1] && scored[1].hit.length === scored[0].hit.length))
                  return false;
                file = scored[0].f;
                ident = scored[0].hit.sort(
                  (a, b) => countIn(scored[0].now, a) - countIn(scored[0].now, b),
                )[0];
                return true;
              })()
            ) {
              // settled by the sentence's own names
            } else {
              keep(
                cands.length > 1
                  ? `${cands.length} files may be meant`
                  : determined
                  ? 'no identifier on that line'
                  : 'no file',
              );
              continue;
            }
          }
          if (file) {
            // settled by the paragraph evidence above
          } else {
            const now = readRepoFile(determined);
            if (now == null) {
              keep('file gone');
              continue;
            }
            const thenL = src(determined);
            ident = start <= thenL.length ? pickIdent(thenL, start, null, now) : null;
            if (!ident) {
              const nowL = now.split('\n');
              ident = start <= nowL.length ? pickIdent(nowL, start, null, now) : null;
            }
            if (!ident) {
              keep('no identifier on that line');
              continue;
            }
            file = determined;
          }
        }
        converted++;
        wroteAnyAnchor = true;
        lastFile = file;
        const inSpan = m[0].startsWith('`');
        if (g.lineRef) {
          result += `${g.lrPath}#${ident}`;
          gateCurrent = resolvePath(g.lrPath, resources);
        } else if (gateCurrent?.file === file && !HEX_LIKE.test(ident)) {
          // Always a code span: the gate reads a bare `#name` only inside one.
          result += `${WRITTEN_OPEN}\`#${ident}\`${WRITTEN_CLOSE}`;
        } else {
          // The gate would read this continuation against another file: name the file.
          const parts = file.split('/');
          let p = parts.pop();
          while (resolvePath(p, resources).file !== file && parts.length) p = `${parts.pop()}/${p}`;
          result += inSpan ? `\`${p}#${ident}\`` : `${p}#${ident}`;
          gateCurrent = { file };
        }
      }
      result += line.slice(last);
      // Collapse only what this pass wrote (`#a`, `#a` → `#a`; `a` — `#a` → `#a`): every
      // continuation it wrote is fenced by WRITTEN_OPEN/CLOSE, so text that was already there,
      // on the same line or not, is never touched.
      if (!wroteAnyAnchor) return line;
      return result
        .replace(
          new RegExp(
            `${WRITTEN_OPEN}(\`#([\\w$-]+)\`)${WRITTEN_CLOSE}(?:, ${WRITTEN_OPEN}\`#\\2\`${WRITTEN_CLOSE})+`,
            'g',
          ),
          (_, first) => `${WRITTEN_OPEN}${first}${WRITTEN_CLOSE}`,
        )
        .replace(
          new RegExp(`\`([\\w$-]+)\`(?: — |: | )${WRITTEN_OPEN}\`#\\1\`${WRITTEN_CLOSE}`, 'g'),
          '`#$1`',
        )
        .replaceAll(WRITTEN_OPEN, '')
        .replaceAll(WRITTEN_CLOSE, '');
    });
    const next = out.join('\n');
    if (next !== text) writeFileSync(docPath, next);
  }
  console.log(`converted ${converted} anchor(s)`);
  if (left.length) {
    console.log(`\n${left.length} anchor(s) left as they are — fix them by hand:`);
    for (const l of left) console.log('  ' + l);
  }
  process.exit(0);
}

console.log(`unknown mode: ${mode} (gate | review | migrate)`);
process.exit(2);
