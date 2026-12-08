import { TranslatableError } from '../../translation/translatable-error.js';
import { withComposeCodeForAttribute } from '../compose-code-utils.js';
import type { Attribute, CustomFormulaContext, LevelAttribute } from '../interfaces.js';
import type { CalculatedAttributeDataType, CalculatedAttributeDateLevel } from '../types.js';
import { isCalculatedAttributeDateLevel } from '../types.js';
import {
  asCalculatedLevelAttribute,
  DimensionalCalculatedAttribute,
  DimensionalLevelAttribute,
} from './attributes.js';

/**
 * Builds the calculated attribute behind {@link customFormula}.
 *
 * @param title - Title of the calculated attribute.
 * @param formula - Formula of the calculated attribute.
 * @param context - Formula context.
 * @param dataType - JAQL data type of the formula's result.
 * @param level - Date level, only with the `datetime` data type.
 * @returns A calculated attribute, at the date level when one is given.
 */
function customFormulaImpl(
  title: string,
  formula: string,
  context: CustomFormulaContext,
  dataType?: CalculatedAttributeDataType,
  level?: CalculatedAttributeDateLevel,
): Attribute {
  // a caller without types (plain JavaScript, parsed code) can pass any level
  if (level !== undefined) {
    if (!isCalculatedAttributeDateLevel(level)) {
      throw new TranslatableError('errors.attribute.calculatedDateLevel.unknownLevel', {
        title,
        level: String(level),
      });
    }
    if (dataType !== 'datetime') {
      throw new TranslatableError('errors.attribute.calculatedDateLevel.notDatetime', {
        title,
        dataType: String(dataType),
      });
    }
  }

  // context keys must be wrapped in brackets to match the references used in the formula
  const newContext = Object.fromEntries(
    Object.entries(context ?? {}).map(([key, value]) => [
      key.startsWith('[') ? key : `[${key}]`,
      value,
    ]),
  );

  const attribute = new DimensionalCalculatedAttribute(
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

  return level === undefined
    ? attribute
    : asCalculatedLevelAttribute(
        attribute,
        level,
        DimensionalLevelAttribute.getDefaultFormatForGranularity(level),
      );
}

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
 * For a formula that returns a date, such as `AddDays([date], 7)`, pass `'datetime'` and a `level`
 * to group the dates by a date level, like a date dimension level (for example
 * `DM.Commerce.Date.Months`). Its default date format is the one a date dimension uses at the same
 * level. The result is then a {@link LevelAttribute}: cast it with `as LevelAttribute` to pass it to
 * the date filters of `filterFactory`, such as `filterFactory.dateRange`. Filters do not support the
 * `Hours`, `MinutesRoundTo30`, `MinutesRoundTo15`, `Minutes` and `Seconds` levels, as for a date
 * dimension. Support for `Seconds` depends on the data source.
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
 * Shift the order date by a week and group it by month.
 * ```ts
 * const shiftedMonth = attributeFactory.customFormula(
 *   'Order Date + 7 Days',
 *   'AddDays([date], 7)',
 *   { date: DM.Commerce.Date },
 *   'datetime',
 *   'Months',
 * );
 * ```
 *
 * Filter the shifted dates to the first quarter of 2024.
 * ```ts
 * const shiftedDay = attributeFactory.customFormula(
 *   'Order Date + 7 Days',
 *   'AddDays([date], 7)',
 *   { date: DM.Commerce.Date },
 *   'datetime',
 *   'Days',
 * ) as LevelAttribute;
 * const filter = filterFactory.dateRange(shiftedDay, '2024-01-01', '2024-03-31');
 * ```
 *
 * @param title - Title of the calculated attribute to be displayed.
 * @param formula - Formula used to compute the attribute's values.
 * @param context - Formula context as a map of names to attributes (and, in advanced cases, measures or filters).
 * @param dataType - Optional JAQL data type of the formula's result (`text`, `numeric` or `datetime`); when omitted, the query client resolves it at query time.
 * @param level - Optional date level to group the dates by; only with the `datetime` data type.
 * @returns A calculated attribute instance; a {@link LevelAttribute} when a level is given.
 * @group Factories
 */
export const customFormula: (
  title: string,
  formula: string,
  context: CustomFormulaContext,
  dataType?: CalculatedAttributeDataType,
  level?: CalculatedAttributeDateLevel,
) => Attribute = withComposeCodeForAttribute(customFormulaImpl, 'customFormula');
