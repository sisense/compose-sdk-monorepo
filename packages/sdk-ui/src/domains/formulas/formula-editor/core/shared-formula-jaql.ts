/**
 * How a shared formula is stored on the instance, and back: the JAQL the formulas API keeps and
 * returns, as opposed to the measures the editor works with.
 */
import type { FormulaContext, FormulaJaql } from '@sisense/sdk-data';

import { uniqueName } from './formula-token';

const TOKEN = /\[([^\]\n]+)\]/g;
const HEX = /^[0-9a-f]+$/i;

/**
 * Whether a context key is one the instance generated when it stored the formula, such as
 * `AD795-24A`: runs of hex digits joined by dashes.
 *
 * @param key - The key, without brackets.
 * @returns Whether the key is generated rather than a name someone chose.
 */
const isGeneratedKey = (key: string): boolean => {
  const parts = key.split('-');
  return parts.length > 1 && parts.every((part) => HEX.test(part));
};

const unbracket = (key: string): string => key.replace(/^\[|\]$/g, '');

/**
 * What a context item reads as once its generated key is gone: its title, and a filter says so,
 * since it stands beside the column it filters — `(Sum([Cost]), [Cost filter])`.
 *
 * @param item - The context item.
 * @returns Its readable name, or `undefined` when it has no title.
 */
function readableName(item: FormulaContext): string | undefined {
  // The instance does not always store a title, whatever the type says.
  const title = typeof item.title === 'string' ? item.title.trim() : '';
  if (!title) return undefined;
  return 'filter' in item ? `${title} filter` : title;
}

/**
 * Renames the keys the instance generated for a stored formula's context (`[AD795-24A]`) to what
 * each item reads as — its title, made unique — in the context and in the formula text alike, and
 * does the same inside each formula the context nests. The instance re-keys every formula it
 * saves, so without this a shared formula reads as a row of codes wherever it is shown.
 *
 * Keys that are not generated are names someone chose — a column, a rename — and stay as they are.
 *
 * @param jaql - The formula as the instance returns it.
 * @returns The same formula with readable keys; the formula itself when there is nothing to rename.
 */
export function humanizeFormulaJaql<T extends FormulaJaql>(jaql: T): T {
  const context = jaql.context;
  if (!context) return jaql;
  const keys = Object.keys(context).map(unbracket);
  const used = new Set(keys.filter((key) => !isGeneratedKey(key)));
  const renamed = new Map<string, string>();
  const nextContext: Record<string, FormulaContext> = {};
  for (const [key, item] of Object.entries(context)) {
    const raw = unbracket(key);
    let name = raw;
    if (isGeneratedKey(raw)) {
      name = uniqueName(readableName(item) ?? raw, used);
      used.add(name);
      renamed.set(raw, name);
    }
    nextContext[`[${name}]`] = 'formula' in item ? humanizeFormulaJaql(item) : item;
  }
  const formula = jaql.formula.replace(TOKEN, (token, name: string) => {
    const next = renamed.get(name);
    return next ? `[${next}]` : token;
  });
  return { ...jaql, formula, context: nextContext };
}

/**
 * The server id a context item carries when it is a shared formula used by reference.
 *
 * @param item - The context item.
 * @returns The id, or `undefined` for anything else.
 */
const oidOf = (item: unknown): string | undefined =>
  typeof item === 'object' && item !== null && 'oid' in item && typeof item.oid === 'string'
    ? item.oid
    : undefined;

/**
 * Turns each shared formula a formula uses into a reference — `{ formulaRef: oid }` — the form the
 * instance stores it in, as Fusion's own editor saves it. The instance resolves the reference when
 * it serves the formula and counts it in the shared formula's usage, so later changes to the shared
 * formula reach this one and it cannot be deleted from under it.
 *
 * @param context - The formula's JAQL context.
 * @returns A copy of the context, with every item that carries an `oid` replaced by its reference.
 */
export function toFormulaRefs(context: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(context).map(([key, item]) => {
      const oid = oidOf(item);
      return [key, oid ? { formulaRef: oid } : item];
    }),
  );
}
