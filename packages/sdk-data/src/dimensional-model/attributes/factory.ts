import { withComposeCodeForAttribute } from '../compose-code-utils.js';
import type { Attribute, CustomFormulaContext } from '../interfaces.js';
import type { CalculatedAttributeDataType } from '../types.js';
import { DimensionalCalculatedAttribute } from './attributes.js';

/**
 * Creates a calculated attribute (a formula-based {@link Attribute}) from a valid custom formula.
 *
 * This is the attribute counterpart of {@link @sisense/sdk-data!measureFactory.customFormula | measureFactory.customFormula}:
 * the resulting element is consumed as an attribute (for example, in the `category`/`breakBy` of a
 * chart's data options, or in `dimensions` of a query) and produces categorical/grouping values
 * rather than an aggregated number.
 *
 * Use square brackets (`[]`) within the `formula` to reference attributes. Each unique reference
 * must be defined using a `property:value` pair in the `context` parameter. Supported functions
 * include string functions (for example `Concat`, `Left`, `Right`, `ReplaceAll`), number
 * functions (`Length`, `ABS`, `ROUND`, `FLOOR`, `CEILING`), arithmetic (`+`, `-`, `*`, `/` and a
 * leading minus, as in `-[cost]`) and conditional expressions (`IF`, `CASE`).
 * See full list of supported [dashboard functions](https://docs.sisense.com/main/SisenseLinux/dashboard-functions-reference.htm#String) for calculated attributes.
 *
 * Pass `dataType` whenever the formula returns numbers (for example `Length`, `ABS`, arithmetic, or
 * a `CASE` that returns numbers). A query resolves a missing type from the server only for a
 * filter or highlight on the attribute; the filter editor and value formatting do not: without
 * `dataType`, the attribute is treated as text, so its filter editor offers text conditions and its
 * numbers may be shown unformatted.
 *
 * @example
 * Combine two attributes into a single text attribute.
 * ```ts
 * const ageAndGender = attributeFactory.customFormula(
 *   'Age & Gender',
 *   'Concat([ageRange], " ", [gender])',
 *   {
 *     ageRange: DM.Commerce.AgeRange,
 *     gender: DM.Commerce.Gender,
 *   },
 * );
 * ```
 *
 * Bucket a numeric attribute into named groups with a `CASE` expression.
 * ```ts
 * const ageGroup = attributeFactory.customFormula(
 *   'Age Group',
 *   "CASE WHEN [ageRange] = '0-18' THEN 'Minor' WHEN [ageRange] = '65+' THEN 'Senior' ELSE 'Adult' END",
 *   { ageRange: DM.Commerce.AgeRange },
 * );
 * ```
 *
 * Compute a number per row, with `dataType` so its filter editor offers numeric conditions.
 * ```ts
 * const categoryLength = attributeFactory.customFormula(
 *   'Category Length',
 *   'Length([category])',
 *   { category: DM.Category.Category },
 *   'numeric',
 * );
 * ```
 *
 * @param title - Title of the calculated attribute to be displayed.
 * @param formula - Formula used to compute the attribute's values.
 * @param context - Formula context as a map of names to attributes (and, in advanced cases, measures or filters).
 * @param dataType - Optional JAQL data type of the formula's result (`text`, `numeric` or `datetime`); when omitted, the query client resolves it at query time.
 * @returns A calculated attribute instance.

 * @group Factories
 */
export const customFormula: (
  title: string,
  formula: string,
  context: CustomFormulaContext,
  dataType?: CalculatedAttributeDataType,
) => Attribute = withComposeCodeForAttribute((title, formula, context, dataType) => {
  // context keys must be wrapped in brackets to match the references used in the formula
  const newContext = Object.fromEntries(
    Object.entries(context ?? {}).map(([key, value]) => [
      key.startsWith('[') ? key : `[${key}]`,
      value,
    ]),
  );

  return new DimensionalCalculatedAttribute(
    title,
    formula,
    newContext,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    dataType,
  );
}, 'customFormula');
