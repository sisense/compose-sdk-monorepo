// @ts-check

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

/**
 * Release tags: maturity tags (one per public declaration) and audience tags (one per in-company
 * entry that serves the declaration).
 */
const MATURITY_TAGS = ['@public', '@beta', '@alpha'];
const AUDIENCE_TAGS = ['@internal', '@sisenseInternal'];
const RELEASE_TAGS = [...MATURITY_TAGS, ...AUDIENCE_TAGS];

// A release tag is any `@tag` token outside code; `{@link ...}` and `` `@internal` `` are not tags.
const TAG_REGEX = new RegExp(`(?<=^|[\\s*])(${RELEASE_TAGS.join('|')})(?![\\w-])`, 'g');
const CODE_REGEX = /```[\s\S]*?(```|$)|`[^`\n]*`/g;

/**
 * @typedef {{
 *  source: string | null;
 *  tier?: 'maturity' | '@internal' | '@sisenseInternal';
 *  allowInternal?: boolean | readonly string[];
 * }} PackageEntry
 *
 * @typedef {{
 *  code: 'unconfigured-entry' | 'unresolved-export' | 'export-tags' | 'detached-tag' | 'non-exported-tag'
 *    | 'tag-after-default';
 *  message: string;
 *  file: string;
 *  line: number;
 *  name?: string;
 *  tags?: string[];
 *  expected?: string[];
 *  entries?: string[];
 *  comment?: { pos: number; end: number };
 * }} TagViolation
 */

/**
 * Release tags in a JSDoc comment, with their offsets in the comment.
 *
 * @param {string} commentText
 * @returns {{ tag: string; index: number }[]}
 */
const findReleaseTags = (commentText) =>
  [...commentText.replace(CODE_REGEX, (code) => ' '.repeat(code.length)).matchAll(TAG_REGEX)].map(
    (match) => ({ tag: match[1], index: match.index || 0 }),
  );

const BLOCK_TAG_REGEX = /(?:^|\n)[ \t]*(?:\/\*\*|\*)?[ \t]*(@\w+)/g;

/**
 * Release tags written inside a `@default` block: TypeDoc reads them as the default value.
 *
 * @param {string} commentText
 * @returns {string[]}
 */
const getTagsAfterDefault = (commentText) =>
  findReleaseTags(commentText)
    .filter(({ index }) => {
      const blockTags = [...commentText.slice(0, index).matchAll(BLOCK_TAG_REGEX)]
        .map((match) => match[1])
        .filter((tag) => !RELEASE_TAGS.includes(tag));
      return ['@default', '@defaultValue'].includes(blockTags.at(-1) || '');
    })
    .map(({ tag }) => tag);

/**
 * @param {string} commentText
 * @returns {string[]}
 */
const getReleaseTags = (commentText) => findReleaseTags(commentText).map(({ tag }) => tag);

/**
 * @param {import('typescript').SourceFile} sourceFile
 * @param {number} pos
 * @returns {number}
 */
const lineOf = (sourceFile, pos) => sourceFile.getLineAndCharacterOfPosition(pos).line + 1;

/**
 * The node a declaration's JSDoc is written on.
 *
 * @param {import('typescript').Node} declaration
 * @returns {import('typescript').Node}
 */
function getDocOwner(declaration) {
  if (ts.isVariableDeclaration(declaration) && ts.isVariableDeclarationList(declaration.parent)) {
    return declaration.parent.parent;
  }
  if (ts.isNamespaceExport(declaration)) {
    return declaration.parent;
  }
  return declaration;
}

/**
 * `/**` comments leading a node; the last one is its doc comment, earlier ones are detached.
 *
 * @param {import('typescript').Node} node
 * @returns {{ pos: number; end: number; text: string }[]}
 */
function getJsDocComments(node) {
  const text = node.getSourceFile().getFullText();
  return (ts.getLeadingCommentRanges(text, node.pos) || [])
    .map(({ pos, end }) => ({ pos, end, text: text.slice(pos, end) }))
    .filter(({ text: comment }) => comment.startsWith('/**') && !comment.startsWith('/**/'));
}

/**
 * The `export * as ns` declaration an export resolves through, if any.
 *
 * @param {import('typescript').TypeChecker} checker
 * @param {import('typescript').Symbol} symbol
 * @returns {import('typescript').NamespaceExport | undefined}
 */
function findNamespaceExport(checker, symbol) {
  /** @type {import('typescript').Symbol | undefined} */
  let current = symbol;
  while (current) {
    const namespaceExport = current.declarations?.find(ts.isNamespaceExport);
    if (namespaceExport) return namespaceExport;
    if ((current.flags & ts.SymbolFlags.Alias) === 0) return undefined;
    current = checker.getImmediateAliasedSymbol(current);
  }
  return undefined;
}

/**
 * Skips expando assignments (`Component.displayName = ...`), which carry no doc comment.
 *
 * @param {import('typescript').Declaration} declaration
 * @returns {boolean}
 */
const isDocumentableDeclaration = (declaration) =>
  !ts.isSourceFile(declaration) &&
  !ts.isBinaryExpression(declaration) &&
  !ts.isPropertyAccessExpression(declaration) &&
  !ts.isIdentifier(declaration);

/**
 * Drops a function's implementation signature when it has overloads: TypeDoc documents the
 * overloads only.
 *
 * @param {import('typescript').Declaration[]} declarations
 * @returns {import('typescript').Declaration[]}
 */
const withoutOverloadImplementation = (declarations) =>
  declarations.some((d) => ts.isFunctionDeclaration(d) && !d.body)
    ? declarations.filter((d) => !(ts.isFunctionDeclaration(d) && d.body))
    : declarations;

/**
 * Maps every declaration a package entry exports to the entries exporting it.
 *
 * @param {import('typescript').Program} program
 * @param {string} srcRoot
 * @param {Record<string, PackageEntry>} entries
 * @param {TagViolation[]} violations
 * @returns {Map<import('typescript').Node, { name: string; entries: Set<string> }>}
 */
function collectExportedDeclarations(program, srcRoot, entries, violations) {
  const checker = program.getTypeChecker();
  /** @type {Map<import('typescript').Node, { name: string; entries: Set<string> }>} */
  const exported = new Map();

  for (const [entryName, { source }] of Object.entries(entries)) {
    if (!source) continue;
    const sourceFile = program.getSourceFile(path.resolve(srcRoot, '..', source));
    if (!sourceFile) {
      throw new Error(`Entry file ${source} is not part of the TypeScript program.`);
    }
    const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      const namespaceExport = findNamespaceExport(checker, symbol);
      const target =
        (symbol.flags & ts.SymbolFlags.Alias) === 0 ? symbol : checker.getAliasedSymbol(symbol);
      const declarations = namespaceExport
        ? [namespaceExport]
        : withoutOverloadImplementation(
            (target.declarations || []).filter(isDocumentableDeclaration),
          );

      if (declarations.length === 0) {
        violations.push({
          code: 'unresolved-export',
          message: `Cannot resolve the declaration of "${symbol.getName()}" exported by ${entryName}.`,
          file: sourceFile.fileName,
          line: 1,
          name: symbol.getName(),
        });
        continue;
      }
      // shortcut: re-exports from other packages are not checked; extend when those packages migrate
      for (const declaration of declarations) {
        if (!declaration.getSourceFile().fileName.startsWith(srcRoot)) continue;
        const record = exported.get(declaration) || { name: symbol.getName(), entries: new Set() };
        record.entries.add(entryName);
        exported.set(declaration, record);
      }
    }
  }

  return exported;
}

/**
 * Declarations a module exported through `export * as ns` exposes: members of the namespace.
 *
 * @param {import('typescript').TypeChecker} checker
 * @param {Iterable<import('typescript').Node>} exportedDeclarations
 * @returns {Set<import('typescript').Node>}
 */
function collectNamespaceMembers(checker, exportedDeclarations) {
  const members = new Set();
  for (const declaration of exportedDeclarations) {
    if (!ts.isNamespaceExport(declaration)) continue;
    const { moduleSpecifier } = declaration.parent;
    const moduleSymbol = moduleSpecifier && checker.getSymbolAtLocation(moduleSpecifier);
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      const target =
        (symbol.flags & ts.SymbolFlags.Alias) === 0 ? symbol : checker.getAliasedSymbol(symbol);
      (target.declarations || []).forEach((member) => members.add(member));
    }
  }
  return members;
}

/**
 * Non-exported interfaces and classes that exported ones extend: their members appear on the
 * exported type's page, so member tags there are allowed.
 *
 * @param {import('typescript').TypeChecker} checker
 * @param {string} srcRoot
 * @param {Iterable<import('typescript').Node>} exportedDeclarations
 * @returns {Set<import('typescript').Node>}
 */
function collectBaseTypes(checker, srcRoot, exportedDeclarations) {
  const seen = new Set(exportedDeclarations);
  const bases = new Set();
  const queue = [...seen];

  /** @param {import('typescript').Node} node */
  const visit = (node) => {
    if (ts.isExpressionWithTypeArguments(node) || ts.isTypeReferenceNode(node)) {
      let symbol = checker.getSymbolAtLocation(
        ts.isTypeReferenceNode(node) ? node.typeName : node.expression,
      );
      if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
      for (const declaration of symbol?.declarations || []) {
        if (!declaration.getSourceFile().fileName.startsWith(srcRoot) || seen.has(declaration)) {
          continue;
        }
        seen.add(declaration);
        bases.add(declaration);
        queue.push(declaration);
      }
    }
    ts.forEachChild(node, visit);
  };

  while (queue.length > 0) {
    const declaration = queue.pop();
    if (declaration && (ts.isInterfaceDeclaration(declaration) || ts.isClassLike(declaration))) {
      declaration.heritageClauses?.forEach(visit);
    }
  }
  return bases;
}

/**
 * Tags an exported declaration must carry, given the entries exporting it.
 *
 * @param {Set<string>} entryNames
 * @param {Record<string, PackageEntry>} entries
 * @param {string[]} tags
 * @param {string} name - the exported name
 * @returns {string | null} what is wrong, or null
 */
function checkExportTags(entryNames, entries, tags, name) {
  const tiers = [...entryNames].map((name) => entries[name]);
  const maturity = tiers.filter(({ tier }) => tier === 'maturity');
  const audience = [
    ...new Set(tiers.map(({ tier }) => tier).filter((tier) => tier !== 'maturity')),
  ];
  // Only two extra tags are allowed: `@sisenseInternal` beside `@alpha` (a public candidate the
  // host uses) and beside `@internal` (shared across packages and used by the host too).
  const maturityTags = tags.filter((tag) => MATURITY_TAGS.includes(tag));

  // shortcut: an `allowInternal` entry treats `@internal` as its tier until its internal APIs move out
  if (
    tags.includes('@internal') &&
    maturity.length > 0 &&
    maturity.every(({ allowInternal }) =>
      Array.isArray(allowInternal) ? allowInternal.includes(name) : allowInternal,
    )
  ) {
    if (!audience.includes('@internal')) audience.push('@internal');
    maturity.length = 0;
  }
  if (maturity.length > 0 && audience.length > 0) {
    return `is exported by both public and in-company entries`;
  }
  if (maturity.length > 0) {
    return maturityTags.length === 1 &&
      tags.every(
        (tag) =>
          MATURITY_TAGS.includes(tag) ||
          (tag === '@sisenseInternal' && maturityTags[0] === '@alpha'),
      )
      ? null
      : `needs exactly one of ${MATURITY_TAGS.join(
          ', ',
        )}, plus @sisenseInternal only beside @alpha`;
  }
  return audience.every((tag) => tags.includes(/** @type {string} */ (tag))) &&
    tags.every(
      (tag) =>
        audience.includes(tag) || (tag === '@sisenseInternal' && audience.includes('@internal')),
    )
    ? null
    : `needs ${audience.join(', ')}, plus @sisenseInternal only beside @internal`;
}

/**
 * Checks that release tags match the package entries: every declaration an entry exports carries
 * the tags of its entries, and nothing else carries release tags.
 *
 * @param {import('typescript').Program} program
 * @param {string} packageRoot
 * @param {Record<string, PackageEntry>} entries - every `exports` key of package.json
 * @returns {TagViolation[]}
 */
function validateEntryTags(program, packageRoot, entries) {
  const checker = program.getTypeChecker();
  const srcRoot = path.join(packageRoot, 'src') + path.sep;
  /** @type {TagViolation[]} */
  const violations = [];

  const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  for (const entryName of Object.keys(packageJson.exports || {})) {
    if (!(entryName in entries)) {
      violations.push({
        code: 'unconfigured-entry',
        message: `Package entry "${entryName}" has no tier in PACKAGE_ENTRIES.`,
        file: path.join(packageRoot, 'package.json'),
        line: 1,
      });
    }
  }
  for (const entryName of Object.keys(entries)) {
    if (!(entryName in (packageJson.exports || {}))) {
      violations.push({
        code: 'unconfigured-entry',
        message: `PACKAGE_ENTRIES lists "${entryName}", which package.json does not export.`,
        file: path.join(packageRoot, 'package.json'),
        line: 1,
      });
    }
  }

  const exported = collectExportedDeclarations(program, srcRoot, entries, violations);
  const bases = collectBaseTypes(checker, srcRoot, exported.keys());
  const namespaceMembers = collectNamespaceMembers(checker, exported.keys());
  /** @type {Map<import('typescript').Node, { name: string; entries: Set<string> }>} */
  const exportedOwners = new Map();
  for (const [declaration, record] of exported) {
    const owner = getDocOwner(declaration);
    const current = exportedOwners.get(owner);
    exportedOwners.set(
      owner,
      current ? { ...current, entries: new Set([...current.entries, ...record.entries]) } : record,
    );
  }

  for (const [owner, { name, entries: entryNames }] of exportedOwners) {
    const docComment = getJsDocComments(owner).at(-1);
    const tags = docComment ? getReleaseTags(docComment.text) : [];
    const problem = checkExportTags(entryNames, entries, tags, name);
    if (!problem) continue;
    const sourceFile = owner.getSourceFile();
    violations.push({
      code: 'export-tags',
      message: `"${name}" (exported by ${[...entryNames].join(', ')}) ${problem}; has ${
        tags.join(', ') || 'no tag'
      }.`,
      file: sourceFile.fileName,
      line: lineOf(sourceFile, owner.getStart()),
      name,
      tags,
      entries: [...entryNames],
      comment: docComment && { pos: docComment.pos, end: docComment.end },
    });
  }

  for (const sourceFile of program.getSourceFiles()) {
    if (!sourceFile.fileName.startsWith(srcRoot)) continue;
    const seen = new Set();

    /** @param {import('typescript').Node} node */
    const visit = (node) => {
      const comments = getJsDocComments(node).filter(({ pos }) => !seen.has(pos));
      comments.forEach(({ pos }) => seen.add(pos));
      comments.forEach((comment, index) => {
        const tags = getReleaseTags(comment.text);
        if (tags.length === 0) return;
        const tagsAfterDefault = getTagsAfterDefault(comment.text);
        if (tagsAfterDefault.length > 0) {
          violations.push({
            code: 'tag-after-default',
            message: `${tagsAfterDefault.join(
              ', ',
            )} after @default reads as the default value; move it above @default.`,
            file: sourceFile.fileName,
            line: lineOf(sourceFile, comment.pos),
            tags,
            comment: { pos: comment.pos, end: comment.end },
          });
        }
        const isDocComment = index === comments.length - 1;
        const violation = getCommentViolation(
          node,
          isDocComment,
          exportedOwners,
          bases,
          namespaceMembers,
        );
        if (!violation) return;
        violations.push({
          code: violation.code,
          message: violation.message,
          file: sourceFile.fileName,
          line: lineOf(sourceFile, comment.pos),
          tags,
          comment: { pos: comment.pos, end: comment.end },
        });
      });
      ts.forEachChild(node, visit);
    };
    // the file's leading comments belong to its first statement
    ts.forEachChild(sourceFile, visit);
  }

  return violations.map((violation) => ({
    ...violation,
    file: path.relative(packageRoot, violation.file).split(path.sep).join('/'),
  }));
}

/**
 * Why a release tag in a comment leading `node` is not allowed, or null when it is.
 *
 * @param {import('typescript').Node} node
 * @param {boolean} isDocComment
 * @param {Map<import('typescript').Node, unknown>} exportedOwners
 * @param {Set<import('typescript').Node>} bases
 * @param {Set<import('typescript').Node>} namespaceMembers - declarations `export * as ns` exposes
 * @returns {{ code: 'detached-tag' | 'non-exported-tag'; message: string } | null}
 */
function getCommentViolation(node, isDocComment, exportedOwners, bases, namespaceMembers) {
  if (!isDocComment) {
    return { code: 'detached-tag', message: 'Release tag in a comment that documents nothing.' };
  }
  if (exportedOwners.has(node)) return null; // checked against its entries above

  /** @type {import('typescript').Node} */
  let top = node;
  let inBody = false;
  while (top.parent && !ts.isSourceFile(top.parent)) {
    if (ts.isFunctionLike(top.parent) && top !== /** @type {any} */ (top.parent).type) {
      inBody = inBody || !ts.isParameter(top);
    }
    top = top.parent;
  }
  const isMember = top !== node && !inBody;
  const topDeclarations = ts.isVariableStatement(top) ? top.declarationList.declarations : [top];
  const isDocumentedType =
    exportedOwners.has(top) || topDeclarations.some((declaration) => bases.has(declaration));

  const isNamespaceMember = topDeclarations.some((declaration) =>
    namespaceMembers.has(declaration),
  );
  if (!inBody && isNamespaceMember) return null;
  if (isMember && isDocumentedType) return null;
  return {
    code: 'non-exported-tag',
    message: isMember
      ? 'Release tag on a member of a declaration no package entry exports.'
      : 'Release tag on a declaration no package entry exports.',
  };
}

module.exports = { validateEntryTags, findReleaseTags };
