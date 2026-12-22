import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

import { deepFreeze } from './deep-freeze';
import { dimensionItemSchema, measureItemSchema } from './item-schemas.generated';

/**
 * What one item of a data options slot holds: an attribute or a measure.
 *
 * @sisenseInternal
 */
export type DataOptionsItemKind = 'dimension' | 'measure';

/** The generated schema of one item, by what the slot it fills accepts. */
const ITEM_SCHEMAS: Readonly<Record<DataOptionsItemKind, JsonSchema>> = {
  dimension: dimensionItemSchema,
  measure: measureItemSchema,
};

/**
 * Whether a kind is one the map declares of its own. An inherited member name such as
 * `__proto__` or `constructor`, which the map itself does not declare, is not — a JavaScript
 * host reaches those through the prototype chain where a plain index would.
 *
 * @param kind - The kind to check.
 * @returns `true` when `ITEM_SCHEMAS` declares a schema of its own for the kind.
 */
const hasItemSchema = (kind: string): kind is DataOptionsItemKind =>
  Object.prototype.hasOwnProperty.call(ITEM_SCHEMAS, kind);

/**
 * The JSON Schema of one item of a data options slot: one dimension or one measure.
 *
 * This is the same item schema `getDataOptionsJsonSchema` embeds in every slot of that kind,
 * served on its own, for a caller that edits or describes one item rather than a whole data
 * options object. It is a standalone draft 7 schema: it carries its own `$schema` and its own
 * `definitions`, so it validates as it is. A slot that accepts both kinds embeds the other kind's
 * schema beside it, so such a slot accepts more than this schema alone: validate a whole slot
 * against the composed data options schema, this one against a single item of a known kind.
 *
 * It describes the **chart JSON** item, the form `translateChartFromJSON` reads — not the
 * `StyledColumn` / `StyledMeasureColumn` props, which hold sdk-data objects. In that JSON a
 * dimension item is a `composeCode` string, a styled column, or a function call for a calculated
 * dimension; a measure item is a styled measure column or a function call. `column` is the item's
 * identity — which attribute or measure it is — and every other property is how that item is
 * styled or treated: colors, number format, sort, chart type on a series, trend and forecast,
 * totals, and the rest.
 *
 * A caller that needs a narrower dialect — the styled properties alone, say — derives it from this
 * schema; the SDK serves the one the translator accepts.
 *
 * The schema is shared and deeply frozen: every caller gets the same object, and a caller that
 * needs a different one clones it before changing it.
 *
 * @example
 * ```ts
 * import { getDataOptionsItemJsonSchema } from '@sisense/sdk-ui/widget-schemas';
 *
 * const schema = getDataOptionsItemJsonSchema('measure');
 * ```
 * @param kind - Which item to describe: `'dimension'` or `'measure'`.
 * @returns That item as JSON Schema, frozen.
 * @throws `TypeError` naming the kind, when it is not one of the two. The type says as much, but
 * a JavaScript host is not bound by it, and an inherited member name would otherwise reach
 * `Object.prototype` through the map and be frozen on the way out.
 * @sisenseInternal
 */
export const getDataOptionsItemJsonSchema = (kind: DataOptionsItemKind): JsonSchema => {
  if (!hasItemSchema(kind)) {
    throw new TypeError(
      `Unknown data options item kind '${kind}': expected 'dimension' or 'measure'.`,
    );
  }
  return deepFreeze(ITEM_SCHEMAS[kind]);
};
