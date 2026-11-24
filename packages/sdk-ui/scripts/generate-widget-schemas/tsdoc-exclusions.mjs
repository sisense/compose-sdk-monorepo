// @ts-check

/**
 * Collects the type members the generated schemas must leave out, by reading the TSDoc of the
 * package sources: a member tagged `@internal` or `@deprecated` is not part of what a host may
 * write, and a function member is not expressible as JSON at all.
 *
 * Inherited members count. The schema generator inlines what a type inherits into the deriving
 * type's own definition, so a base type that is never exported leaves no definition of its own to
 * prune: an excluded member of a base must be removed from every type that extends it.
 *
 * Syntax only, no type checker: members and base types are matched by the names their declarations
 * carry, which is how the generated schema names its definitions too.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

/** TSDoc tags that take a member out of the generated schemas. */
const EXCLUDING_TAGS = new Set(['internal', 'deprecated']);

/**
 * Directories whose declarations are not package sources: fixtures, demos and stories may declare
 * a type under a name a real source file also uses, and their TSDoc is not the SDK's contract.
 */
const NON_SOURCE_DIRS = new Set([
  '__mocks__',
  '__demo__',
  '__stories__',
  '__test-helpers__',
  '__dev-docs__',
  '__snapshots__',
  '__exclude__',
]);

/**
 * Type utilities that build a type from another one. The members excluded from the argument are
 * excluded from the result: `Omit` keeps them, and `Pick` drops them anyway, so following the
 * first type argument is right for the first and harmless for the second.
 */
const PASS_THROUGH_UTILITIES = new Set([
  'Pick',
  'Omit',
  'Partial',
  'Required',
  'Readonly',
  'NonNullable',
]);

/**
 * Every `.ts`/`.tsx` file under a directory, except declaration files, test files and the
 * directories that hold no package sources.
 *
 * @param {string} directory - The directory to walk.
 * @returns {string[]} Absolute file paths.
 */
const sourceFilesOf = (directory) =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      return NON_SOURCE_DIRS.has(entry) ? [] : sourceFilesOf(path);
    }
    if (!/\.tsx?$/.test(entry) || entry.endsWith('.d.ts')) return [];
    if (/\.(test|stories)\.tsx?$/.test(entry)) return [];
    return [path];
  });

/**
 * Whether a member's own TSDoc carries a tag that excludes it.
 *
 * @param {ts.Node} member - The member declaration.
 * @returns {boolean} `true` when the member is tagged `@internal` or `@deprecated`.
 */
const isExcludedByTag = (member) =>
  ts.getJSDocTags(member).some((tag) => EXCLUDING_TAGS.has(tag.tagName.text));

/**
 * Whether a member holds a function, which no JSON Schema can describe.
 *
 * @param {ts.TypeElement} member - The member declaration.
 * @returns {boolean} `true` for a method or a function-typed property.
 */
const isFunctionMember = (member) =>
  ts.isMethodSignature(member) ||
  (ts.isPropertySignature(member) &&
    member.type !== undefined &&
    (ts.isFunctionTypeNode(member.type) || ts.isConstructorTypeNode(member.type)));

/**
 * The name of a type member, when it has a plain one.
 *
 * @param {ts.TypeElement} member - The member declaration.
 * @returns {string | undefined} The member name, or `undefined` for an index signature.
 */
const memberNameOf = (member) => {
  const name = /** @type {{ name?: ts.PropertyName }} */ (member).name;
  if (name === undefined) return undefined;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  return undefined;
};

/**
 * The name a type reference stands for, following the utilities that build a type from another.
 *
 * @param {ts.Node} node - A type reference or a heritage clause expression.
 * @returns {string[]} The base type names it reaches.
 */
const referencedNames = (node) => {
  const name = ts.isTypeReferenceNode(node)
    ? ts.isIdentifier(node.typeName)
      ? node.typeName.text
      : undefined
    : ts.isExpressionWithTypeArguments(node) && ts.isIdentifier(node.expression)
    ? node.expression.text
    : undefined;
  if (name === undefined) return [];
  const typeArguments = /** @type {{ typeArguments?: ts.NodeArray<ts.TypeNode> }} */ (node)
    .typeArguments;
  if (PASS_THROUGH_UTILITIES.has(name) && typeArguments && typeArguments.length > 0) {
    return referencedNames(typeArguments[0]);
  }
  return [name];
};

/**
 * The members a type declaration declares itself, and the types it builds on.
 *
 * @param {ts.InterfaceDeclaration | ts.TypeAliasDeclaration} declaration - The declaration.
 * @returns {{ own: string[]; bases: string[] }} Its excluded members and its base type names.
 */
const declaredBy = (declaration) => {
  /** @type {ts.TypeElement[]} */
  const members = [];
  /** @type {string[]} */
  const bases = [];
  const visit = (/** @type {ts.Node} */ node) => {
    // Members of the declaration itself and of the object types a union or intersection joins; a
    // nested object type inside a member is reached through its own declaration instead.
    if (ts.isTypeLiteralNode(node) || ts.isInterfaceDeclaration(node))
      members.push(...node.members);
    if (ts.isTypeReferenceNode(node)) bases.push(...referencedNames(node));
    if (
      ts.isTypeAliasDeclaration(node) ||
      ts.isUnionTypeNode(node) ||
      ts.isIntersectionTypeNode(node) ||
      ts.isParenthesizedTypeNode(node)
    ) {
      node.forEachChild(visit);
    }
  };
  visit(declaration);
  (ts.isInterfaceDeclaration(declaration) ? declaration.heritageClauses ?? [] : []).forEach(
    (clause) => clause.types.forEach((type) => bases.push(...referencedNames(type))),
  );
  return {
    own: members
      .filter((member) => isExcludedByTag(member) || isFunctionMember(member))
      .map(memberNameOf)
      .filter((name) => name !== undefined),
    bases,
  };
};

/**
 * Reads the package sources and maps each declared type name to the members the generated schemas
 * must leave out, its own and the ones it inherits.
 *
 * Declarations are keyed by bare type name, as the generated definitions are. Two source types of
 * the same name therefore share one entry and their exclusions are merged; the walk skips
 * fixtures, demos and stories so the names that collide are package sources only.
 *
 * @param {string} sourceRoot - Absolute path of the package's `src` directory.
 * @returns {Map<string, Set<string>>} Type name → excluded member names, inherited ones included.
 */
export const collectExcludedMembers = (sourceRoot) => {
  /** @type {Map<string, { own: string[]; bases: string[] }>} */
  const declarations = new Map();
  sourceFilesOf(sourceRoot).forEach((file) => {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    source.statements.forEach((statement) => {
      if (!ts.isInterfaceDeclaration(statement) && !ts.isTypeAliasDeclaration(statement)) return;
      const { own, bases } = declaredBy(statement);
      const previous = declarations.get(statement.name.text) ?? { own: [], bases: [] };
      declarations.set(statement.name.text, {
        own: [...previous.own, ...own],
        bases: [...previous.bases, ...bases],
      });
    });
  });

  /** @type {Map<string, Set<string>>} */
  const resolved = new Map();
  const excludedOf = (/** @type {string} */ name, /** @type {Set<string>} */ seen) => {
    const cached = resolved.get(name);
    if (cached) return cached;
    const declaration = declarations.get(name);
    if (!declaration || seen.has(name)) return new Set();
    const members = new Set([
      ...declaration.own,
      ...declaration.bases.flatMap((base) => [...excludedOf(base, new Set([...seen, name]))]),
    ]);
    // Only a fully resolved set is cached: one cut short by a cycle is not the whole answer.
    if (seen.size === 0) resolved.set(name, members);
    return members;
  };

  return new Map(
    [...declarations.keys()]
      .map((name) => /** @type {[string, Set<string>]} */ ([name, excludedOf(name, new Set())]))
      .filter(([, members]) => members.size > 0),
  );
};
