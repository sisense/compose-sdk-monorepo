// @ts-check

/**
 * Reads each built-in widget type's `*DataOptions` type and writes down what it holds: every key,
 * whether the key takes dimension items, measure items or either, whether it holds one item or a
 * list, and the values of a key that is a union of literals.
 *
 * The reference is generated from the SDK's own types and is compared with the hand-written
 * manifests by the agreement test, so the two sources stay independent: neither is derived from
 * the other.
 */
import ts from 'typescript';

/** Type names that stand for a dimension item in data options. */
const DIMENSION_NAMES = /(Attribute|Dimension|^Column$|CalculatedColumn|StyledColumn)/;

/** Type names that stand for a measure item in data options. */
const MEASURE_NAMES = /Measure/;

/**
 * The constituents of a type: the members of a union, or the type itself.
 *
 * @param {ts.Type} type - The type to split.
 * @returns {readonly ts.Type[]} Its constituents.
 */
const constituentsOf = (type) => (type.isUnion() ? type.types : [type]);

/**
 * The declared name of a type, when it has one.
 *
 * @param {ts.Type} type - The type to name.
 * @returns {string} The type's name, or an empty string.
 */
const nameOf = (type) => type.aliasSymbol?.name ?? type.getSymbol()?.getName() ?? '';

/**
 * What a key's items are, judged by the type names its value reaches.
 *
 * @param {readonly ts.Type[]} items - The constituents of the key's item type.
 * @returns {'dimension' | 'measure' | 'either' | 'other'} The item kind.
 */
const itemKindOf = (items) => {
  const names = items.map(nameOf);
  const dimension = names.some((name) => DIMENSION_NAMES.test(name));
  const measure = names.some((name) => MEASURE_NAMES.test(name));
  if (dimension && measure) return 'either';
  if (dimension) return 'dimension';
  if (measure) return 'measure';
  return 'other';
};

/**
 * The string values of a key that is a union of string literals.
 *
 * @param {readonly ts.Type[]} constituents - The constituents of the key's type.
 * @returns {string[] | undefined} The values, or `undefined` when the key is not such a union.
 */
const literalValuesOf = (constituents) => {
  const values = constituents.filter((type) => type.isStringLiteral()).map((type) => type.value);
  return values.length === constituents.length && values.length > 0 ? values : undefined;
};

/**
 * Describes one key of a `*DataOptions` type.
 *
 * @param {ts.TypeChecker} checker - The program's type checker.
 * @param {ts.Symbol} property - The key's symbol.
 * @param {ts.Node} location - A node the key's type is read at.
 * @returns {Record<string, unknown>} The key's reference entry.
 */
const toKeyReference = (checker, property, location) => {
  const declared = checker.getTypeOfSymbolAtLocation(property, location);
  const defined = constituentsOf(declared).filter(
    (type) => (type.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void)) === 0,
  );
  const optional = (property.flags & ts.SymbolFlags.Optional) !== 0;
  const lists = defined.filter((type) => checker.isArrayType(type) || checker.isTupleType(type));
  const list = lists.length > 0;
  const items = (
    list
      ? lists.flatMap((type) => checker.getTypeArguments(/** @type {ts.TypeReference} */ (type)))
      : defined
  ).flatMap(constituentsOf);
  const values = literalValuesOf(items);
  return {
    key: property.getName(),
    kind: itemKindOf(items),
    list,
    optional,
    ...(values === undefined ? {} : { values }),
  };
};

/**
 * A program over one source file and everything it imports, with the package's compiler options.
 *
 * Built with the workspace's own TypeScript, so the node kinds and type flags read below are the
 * ones this program produced.
 *
 * @param {string} tsconfigPath - Absolute path of the package's tsconfig.
 * @param {string} rootFile - Absolute path of the file to start from.
 * @returns {ts.Program} The program.
 */
const programOf = (tsconfigPath, rootFile) => {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    tsconfigPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
      },
    },
  );
  if (!parsed) throw new Error(`Cannot read ${tsconfigPath}`);
  return ts.createProgram([rootFile], { ...parsed.options, noEmit: true });
};

/**
 * Reads the `DataOptionsOf` map and describes every key of every type it lists.
 *
 * @param {string} tsconfigPath - Absolute path of the package's tsconfig.
 * @param {string} mapFile - Absolute path of the file that declares `DataOptionsOf`.
 * @returns {Record<string, readonly Record<string, unknown>[]>} Widget key → its data options keys.
 */
export const collectDataOptionsReference = (tsconfigPath, mapFile) => {
  const program = programOf(tsconfigPath, mapFile);
  const checker = program.getTypeChecker();
  const source = program.getSourceFiles().find((file) => file.fileName === mapFile);
  if (!source) throw new Error(`The program does not include ${mapFile}`);
  const aliasNamed = (/** @type {string} */ name) => {
    const found = source.statements.find(
      (statement) => ts.isTypeAliasDeclaration(statement) && statement.name.text === name,
    );
    if (!found) throw new Error(`${mapFile} declares no ${name}`);
    return /** @type {ts.TypeAliasDeclaration} */ (found);
  };
  const alias = aliasNamed('DataOptionsOf');
  const alsoAccepted = aliasNamed('AlsoAcceptedDataOptionsOf');
  const map = checker.getTypeAtLocation(alias.type);
  /** The keys of the further shapes a type accepts, keyed by widget key. */
  const extraProperties = new Map(
    checker
      .getTypeAtLocation(alsoAccepted.type)
      .getProperties()
      .map((widget) => [
        widget.getName(),
        checker.getTypeOfSymbolAtLocation(widget, alsoAccepted).getProperties(),
      ]),
  );
  return Object.fromEntries(
    map.getProperties().map((widget) => {
      const name = widget.getName();
      const properties = checker.getTypeOfSymbolAtLocation(widget, alias).getProperties();
      const declared = new Set(properties.map((property) => property.getName()));
      // A key only the further shape declares is optional: the main shape does without it.
      const extra = (extraProperties.get(name) ?? []).filter(
        (property) => !declared.has(property.getName()),
      );
      return [
        name,
        [
          ...properties.map((property) => toKeyReference(checker, property, alias)),
          ...extra.map((property) => ({
            ...toKeyReference(checker, property, alsoAccepted),
            optional: true,
          })),
        ].sort((left, right) => String(left.key).localeCompare(String(right.key))),
      ];
    }),
  );
};
