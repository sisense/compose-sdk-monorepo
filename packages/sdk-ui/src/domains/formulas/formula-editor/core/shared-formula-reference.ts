/**
 * A shared formula used inside another formula, kept as a reference to it rather than a copy.
 */
import { type CalculatedMeasure, DimensionalCalculatedMeasure } from '@sisense/sdk-data';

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
