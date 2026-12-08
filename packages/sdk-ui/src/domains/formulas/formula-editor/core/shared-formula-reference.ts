/**
 * A shared formula used inside another formula, kept as a reference to it rather than a copy.
 */
import {
  type CalculatedMeasure,
  DimensionalCalculatedMeasure,
  RankingFilter,
} from '@sisense/sdk-data';

import type { SharedFormula } from '../types';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const withOid = (jaql: unknown, oid: string): unknown => (isObject(jaql) ? { ...jaql, oid } : jaql);

/**
 * A shared formula as a token of another formula: the calculated measure it stands for, whose JAQL
 * also names the shared formula by its server id. Fusion stores a context item with an `oid` as a
 * reference and counts it in the shared formula's usage; without the id the formula is saved as an
 * anonymous copy that later edits to the shared formula never reach.
 */
class SharedFormulaReference extends DimensionalCalculatedMeasure {
  readonly oid: string;

  constructor(measure: CalculatedMeasure, oid: string) {
    super(
      measure.name,
      measure.expression,
      measure.context,
      measure.getFormat(),
      measure.description,
      measure.getSort(),
      undefined,
      undefined,
      undefined,
      // A formula that answers with a date says so only through the type it was stored with.
      'datatype' in measure && typeof measure.datatype === 'string' ? measure.datatype : undefined,
    );
    this.oid = oid;
  }

  override jaql(nested?: boolean): unknown {
    const result: unknown = super.jaql(nested);
    // As a context item the JAQL is the item itself; on its own it sits under `jaql`.
    if (nested === true) return withOid(result, this.oid);
    return isObject(result) ? { ...result, jaql: withOid(result.jaql, this.oid) } : result;
  }
}

/**
 * The shared formula as a token of another formula, kept as a reference to the shared formula.
 *
 * @param measure - The calculated measure the shared formula stands for.
 * @param oid - The shared formula's server id.
 * @returns A calculated measure that reads the same, and whose JAQL carries `oid`.
 */
export function referenceSharedFormula(measure: CalculatedMeasure, oid: string): CalculatedMeasure {
  return new SharedFormulaReference(measure, oid);
}

/**
 * The server id of the shared formula a token's element refers to.
 *
 * @param element - The element behind a token.
 * @returns The id, or `undefined` when the element is not a reference to a shared formula.
 */
export function sharedFormulaOidOf(element: unknown): string | undefined {
  return element instanceof SharedFormulaReference ? element.oid : undefined;
}

const isCalculatedMeasure = (element: unknown): element is CalculatedMeasure =>
  isObject(element) && typeof element.expression === 'string' && isObject(element.context);

/**
 * Whether the element behind a token stands for a shared formula: by the server id it refers to,
 * or — for a copy that came in with a formula, which carries none — by name, as Fusion's own editor
 * matches them.
 *
 * @param element - The element behind a token.
 * @param formula - The shared formula.
 * @returns Whether the token is that shared formula.
 */
export function refersToSharedFormula(
  element: unknown,
  formula: Pick<SharedFormula, 'name' | 'oid'>,
): boolean {
  const oid = sharedFormulaOidOf(element);
  if (oid) return oid === formula.oid;
  return isCalculatedMeasure(element) && element.name === formula.name;
}

/**
 * Keeps each shared formula a formula uses as a reference, also those that arrived as copies: a
 * formula loaded for editing names the shared formulas in it only by their titles. Matched by name
 * against the shared formulas the editor lists, as Fusion's own editor matches them.
 *
 * @param context - The formula's context, keyed by token name.
 * @param savedFormulas - The shared formulas the editor lists.
 * @returns The context, with every calculated measure named like a listed shared formula replaced
 *   by a reference to it; the same object when there is nothing to replace.
 */
export function referenceSharedFormulas<T>(
  context: Record<string, T>,
  savedFormulas: readonly SharedFormula[],
): Record<string, T | CalculatedMeasure> {
  let next: Record<string, T | CalculatedMeasure> | undefined;
  for (const [key, element] of Object.entries(context)) {
    if (!isCalculatedMeasure(element) || sharedFormulaOidOf(element)) continue;
    const oid = savedFormulas.find(
      (formula) => formula.oid && refersToSharedFormula(element, formula),
    )?.oid;
    if (!oid) continue;
    next = next ?? { ...context };
    next[key] = referenceSharedFormula(element, oid);
  }
  return next ?? context;
}

/** A shared formula as a save left it: what the formulas that use it read of it from then on. */
export interface SavedSharedFormula {
  /** Its new definition; none when only its details changed. */
  definition?: CalculatedMeasure;
  /**
   * The type the server read the new definition as. Without it, a token keeps the type it was
   * stored with: the editor's own definition carries none.
   */
  datatype?: string;
  /** Its name now. */
  name: string;
  /** Its description now. */
  description?: string;
}

/**
 * The type a calculated measure was stored with: a formula that answers with a date says so only
 * through it.
 *
 * @param measure - The measure.
 * @returns The type, or `undefined` when it was stored with none.
 */
const storedDatatype = (measure: CalculatedMeasure): string | undefined =>
  'datatype' in measure && typeof measure.datatype === 'string' ? measure.datatype : undefined;

/**
 * A calculated measure under the given name, context, description and stored type, its expression,
 * format and sort kept.
 *
 * @param measure - The measure.
 * @param name - The name.
 * @param context - The context.
 * @param description - The description.
 * @param datatype - The type it is stored with.
 * @returns The measure.
 */
function measureWith(
  measure: CalculatedMeasure,
  name: string,
  context: CalculatedMeasure['context'],
  description: string | undefined,
  datatype: string | undefined,
): CalculatedMeasure {
  return new DimensionalCalculatedMeasure(
    name,
    measure.expression,
    context,
    measure.getFormat(),
    description,
    measure.getSort(),
    undefined,
    undefined,
    undefined,
    datatype,
  );
}

/**
 * One element of a context as a shared formula's save leaves it: the element itself when it is that
 * shared formula, or a formula that uses it, as a nested shared formula does.
 *
 * @param element - The element.
 * @param formula - The shared formula as it was before the save.
 * @param saved - The shared formula as the save left it.
 * @returns The element updated, or the same element when the save does not change it.
 */
function withSavedIn<T>(
  element: T,
  formula: Pick<SharedFormula, 'name' | 'oid'>,
  saved: SavedSharedFormula,
): T | CalculatedMeasure {
  if (!isCalculatedMeasure(element)) return element;
  if (refersToSharedFormula(element, formula)) {
    // An element under the formula's name takes the new one; a name of the user's own stays.
    const name = element.name === formula.name ? saved.name : element.name;
    // No description reads the same as an empty one.
    const sameDescription = (saved.description ?? '') === (element.description ?? '');
    if (!saved.definition && name === element.name && sameDescription) return element;
    const source = saved.definition ?? element;
    const datatype = saved.datatype ?? storedDatatype(element);
    const updated = measureWith(source, name, source.context, saved.description, datatype);
    return formula.oid ? referenceSharedFormula(updated, formula.oid) : updated;
  }
  const context = withSavedSharedFormula(element.context, formula, saved);
  if (context === element.context) return element;
  const updated = measureWith(
    element,
    element.name,
    context,
    element.description,
    storedDatatype(element),
  );
  const oid = sharedFormulaOidOf(element);
  return oid ? referenceSharedFormula(updated, oid) : updated;
}

/**
 * A formula's context once a shared formula it uses is saved, as Fusion's own editor updates the
 * formula it returns to: each element of that shared formula reads its new definition, name and
 * description, also inside another shared formula that uses it. The keys, the formula's token
 * names, stay as they are.
 *
 * @param context - The formula's context, keyed by token name.
 * @param formula - The shared formula as it was before the save: its server id, and its name, which
 *   a copy that carries no id is matched by.
 * @param saved - The shared formula as the save left it.
 * @returns The context updated; the same object when the save does not change it.
 */
export function withSavedSharedFormula<T>(
  context: Record<string, T>,
  formula: Pick<SharedFormula, 'name' | 'oid'>,
  saved: SavedSharedFormula,
): Record<string, T | CalculatedMeasure> {
  let next: Record<string, T | CalculatedMeasure> | undefined;
  for (const [key, element] of Object.entries(context)) {
    const updated = withSavedIn(element, formula, saved);
    if (updated === element) continue;
    next = next ?? { ...context };
    next[key] = updated;
  }
  return next ?? context;
}

/**
 * Whether an element is a Top or Bottom filter, by the mark sdk-data's own `isRankingFilter` reads —
 * a context holds elements of any kind.
 *
 * @param element - The element.
 * @returns Whether it is a ranking filter.
 */
const isRanking = (element: unknown): element is RankingFilter =>
  isObject(element) && element.__serializable === 'RankingFilter';

/**
 * One element of a context once a shared formula is deleted: a copy of its definition when it is
 * that shared formula; a formula that uses it, or a Top or Bottom filter ranked by one, with such a
 * copy inside. An element stays the kind of element it was.
 *
 * @param element - The element.
 * @param oid - The deleted shared formula's server id.
 * @returns The element updated, or the same element when it does not use the formula.
 */
function withoutIn<T>(element: T, oid: string): T;
function withoutIn(element: unknown, oid: string): unknown {
  if (isRanking(element)) {
    const measure = withoutIn(element.measure, oid);
    if (measure === element.measure) return element;
    const { attribute, operator, count, config } = element;
    return new RankingFilter(attribute, measure, operator, count, config);
  }
  if (!isCalculatedMeasure(element)) return element;
  const own = sharedFormulaOidOf(element);
  const deleted = own === oid;
  // The deleted formula cannot use itself, so only another formula's context needs a look.
  const context = deleted ? element.context : withoutSharedFormula(element.context, oid);
  if (!deleted && context === element.context) return element;
  const copy = measureWith(
    element,
    element.name,
    context,
    element.description,
    storedDatatype(element),
  );
  return own && !deleted ? referenceSharedFormula(copy, own) : copy;
}

/**
 * Elements once a shared formula they use is deleted, as the instance detaches it from the formulas
 * it saved: each one that refers to it — also inside another formula, or in what a Top or Bottom
 * filter ranks by — reads a copy of its definition instead: the same, referring to nothing the
 * instance no longer has. A formula's context, its renamed tokens and its token filters all go
 * through here.
 *
 * @param context - The elements, by name.
 * @param oid - The deleted shared formula's server id.
 * @returns The elements without a reference to it; the same object when none had one.
 */
export function withoutSharedFormula<T>(
  context: Record<string, T>,
  oid: string,
): Record<string, T> {
  let next: Record<string, T> | undefined;
  for (const [key, element] of Object.entries(context)) {
    const updated = withoutIn(element, oid);
    if (updated === element) continue;
    next = next ?? { ...context };
    next[key] = updated;
  }
  return next ?? context;
}

/**
 * What a shared formula produces, read off the kind the instance stores it as: a calculated
 * dimension (or a column saved as a formula) is used as a calculated dimension, anything else as a
 * measure, the split Fusion's own shared formula list makes.
 *
 * @param formula - The shared formula, by its stored kind.
 * @returns `calculatedDimension` for a dimension or a calculated dimension, `measure` otherwise.
 */
export function sharedFormulaOutputType(
  formula: Pick<SharedFormula, 'kind'>,
): 'measure' | 'calculatedDimension' {
  // shortcut: a formula saved before instances recorded its kind counts as a measure, while Fusion
  // guesses it from the formula's text and context; port that guess if old calculated dimensions
  // turn up in measure lists.
  return formula.kind === 'dimension' || formula.kind === 'calculated_dimension'
    ? 'calculatedDimension'
    : 'measure';
}
