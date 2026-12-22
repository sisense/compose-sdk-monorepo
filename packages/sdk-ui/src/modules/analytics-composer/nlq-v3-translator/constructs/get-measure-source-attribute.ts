import { getFunctionSchema } from '../shared/expression/factory-function-schemas.js';
import { isFunctionCall, isStyledMeasureColumnJSON, type QueryElementItemJSON } from '../types.js';

const MEASURE_FUNCTION_PREFIX = 'measureFactory.';

/**
 * Names the attribute a plain aggregation measure aggregates.
 *
 * Use it to offer that attribute as a dimension candidate: a measure such as
 * `measureFactory.sum('DM.Commerce.Revenue')` hides the column a chart may need unaggregated, and
 * this is the only way to recover it without reimplementing the measure schemas.
 *
 * The answer carries no data type — `measureFactory.count('DM.Commerce.Country')` answers with a
 * text attribute. Apply your own data-type check before using the result where numbers are
 * required.
 *
 * It answers for a `measureFactory` call whose schema takes an attribute as its first argument,
 * and for the styled form of one. Every other element answers `null`.
 *
 * @param item - A query JSON element: a measure function call, a styled measure, a dimension or a
 *   filter.
 * @returns The attribute's compose code, for example `DM.Commerce.Revenue`; `null` when the
 *   element aggregates no single attribute — a dimension, a filter, `measureFactory.customFormula`,
 *   `measureFactory.constant`, any measure built over another measure (arithmetic, time-based such
 *   as `yearToDateSum`, `rank`, `trend`, `forecast`, …), or a function the translators do not know.
 *
 * @sisenseInternal
 */
export function getMeasureSourceAttribute(item: QueryElementItemJSON): string | null {
  const call = isStyledMeasureColumnJSON(item) ? item.column : item;

  // The factory prefix, not the schema, is what makes this a measure: `filterFactory` functions
  // take an attribute first as well, and answering with one would belie this function's name.
  // `isFunctionCall` checks only that the keys are there, so the shapes are checked here too: a
  // host reads this over model output, and the contract above is that anything else answers `null`.
  if (
    !isFunctionCall(call) ||
    typeof call.function !== 'string' ||
    !call.function.startsWith(MEASURE_FUNCTION_PREFIX) ||
    !Array.isArray(call.args)
  ) {
    return null;
  }

  const schema = getFunctionSchema(call.function);
  if (schema?.[0]?.type !== 'Attribute') {
    return null;
  }

  const firstArg = call.args[0];
  return typeof firstArg === 'string' ? firstArg : null;
}
