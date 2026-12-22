/* eslint-disable sonarjs/no-duplicate-string */

/**
 * Comprehensive schema definitions for validating arguments to measureFactory and filterFactory functions.
 */
import type { ArgSchema } from '../../types.js';

// Function schema registry mapping function paths to their argument schemas
export const FACTORY_FUNCTION_SCHEMAS: Record<string, ArgSchema[]> = {
  // ==================== MEASURE FACTORY FUNCTIONS ====================

  // Basic aggregations
  'measureFactory.sum': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.average': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.avg': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.min': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.max': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.median': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.stdev': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.variance': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.count': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.countDistinct': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.aggregate': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true }, // aggregationType
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],

  // Constants and formulas
  'measureFactory.constant': [{ type: 'number', required: true }],
  'measureFactory.customFormula': [
    { type: 'string', required: true, isName: true }, // title
    { type: 'string', required: true }, // formula
    { type: 'CustomFormulaContext', required: true }, // context
    { type: 'string', required: false }, // format
    { type: 'string', required: false }, // description
  ],

  // A calculated dimension: the attribute counterpart of measureFactory.customFormula. Same
  // title/formula/context shape, but consumed as a grouping key rather than an aggregation.
  'attributeFactory.customFormula': [
    { type: 'string', required: true, isName: true }, // title
    { type: 'string', required: true }, // formula
    { type: 'CustomFormulaContext', required: true }, // context
    { type: 'string', required: false }, // dataType
    { type: 'string', required: false }, // level, for a datetime formula
  ],

  // Arithmetic operations
  'measureFactory.add': [
    { type: 'Measure | number', required: true },
    { type: 'Measure | number', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'boolean', required: false }, // withParentheses
  ],
  'measureFactory.subtract': [
    { type: 'Measure | number', required: true },
    { type: 'Measure | number', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'boolean', required: false }, // withParentheses
  ],
  'measureFactory.multiply': [
    { type: 'Measure | number', required: true },
    { type: 'Measure | number', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'boolean', required: false }, // withParentheses
  ],
  'measureFactory.divide': [
    { type: 'Measure | number', required: true },
    { type: 'Measure | number', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'boolean', required: false }, // withParentheses
  ],

  // Advanced analytics
  'measureFactory.measuredValue': [
    { type: 'Measure', required: true },
    { type: 'Filter[]', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // format
  ],
  'measureFactory.rank': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'string', required: false }, // sort
    { type: 'string', required: false }, // rankType
    { type: 'Attribute[]', required: false }, // groupBy
  ],
  'measureFactory.trend': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'any', required: false }, // options
  ],
  'measureFactory.forecast': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
    { type: 'any', required: false }, // options
  ],

  // Time-based aggregations
  'measureFactory.yearToDateSum': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.quarterToDateSum': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.monthToDateSum': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.weekToDateSum': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.runningSum': [
    { type: 'Measure', required: true },
    { type: 'boolean', required: false }, // continuous
    { type: 'string', required: false, isName: true }, // name
  ],

  // Growth and difference calculations
  'measureFactory.growth': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.growthRate': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.growthPastWeek': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.growthPastMonth': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.growthPastQuarter': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.growthPastYear': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.difference': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.diffPastWeek': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.diffPastMonth': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.diffPastQuarter': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.diffPastYear': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],

  // Past period measures
  'measureFactory.pastDay': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.pastWeek': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.pastMonth': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.pastQuarter': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],
  'measureFactory.pastYear': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],

  // Statistics
  'measureFactory.contribution': [
    { type: 'Measure', required: true },
    { type: 'string', required: false, isName: true }, // name
  ],

  // ==================== FILTER FACTORY FUNCTIONS ====================

  // Logical filters
  'filterFactory.union': [
    { type: 'Filter[]', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.intersection': [
    { type: 'Filter[]', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.exclude': [
    { type: 'Filter', required: true },
    { type: 'Filter', required: false }, // input filter
    { type: 'BaseFilterConfig', required: false },
  ],

  // Text filters
  'filterFactory.contains': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.doesntContain': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.startsWith': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.doesntStartWith': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.endsWith': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.doesntEndWith': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.like': [
    { type: 'Attribute', required: true },
    { type: 'string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.equals': [
    { type: 'Attribute', required: true },
    { type: 'string | number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.doesntEqual': [
    { type: 'Attribute', required: true },
    { type: 'string | number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.isEmpty': [
    { type: 'Attribute', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.isNotEmpty': [
    { type: 'Attribute', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],

  // Numeric filters
  'filterFactory.greaterThan': [
    { type: 'Attribute', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.greaterThanOrEqual': [
    { type: 'Attribute', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.lessThan': [
    { type: 'Attribute', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.lessThanOrEqual': [
    { type: 'Attribute', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.between': [
    { type: 'Attribute', required: true },
    { type: 'number', required: true }, // valueA
    { type: 'number', required: true }, // valueB
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.betweenNotEqual': [
    { type: 'Attribute', required: true },
    { type: 'number', required: true }, // valueA
    { type: 'number', required: true }, // valueB
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.numeric': [
    { type: 'Attribute', required: true },
    { type: 'string', required: false }, // operatorA
    { type: 'number', required: false }, // valueA
    { type: 'string', required: false }, // operatorB
    { type: 'number', required: false }, // valueB
    { type: 'BaseFilterConfig', required: false },
  ],

  // Custom JAQL filters (Fusion advanced filters)
  'filterFactory.customFilter': [
    { type: 'Attribute', required: true },
    { type: 'any', required: true }, // filter JAQL
    { type: 'BaseFilterConfig', required: false },
  ],

  // Member filters
  'filterFactory.members': [
    { type: 'Attribute', required: true },
    { type: 'string[]', required: true },
    { type: 'MembersFilterConfig', required: false },
  ],

  // Date filters
  'filterFactory.dateFrom': [
    { type: 'LevelAttribute | CalculatedLevelAttribute', required: true },
    { type: 'Date | string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.dateTo': [
    { type: 'LevelAttribute | CalculatedLevelAttribute', required: true },
    { type: 'Date | string', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.dateRange': [
    { type: 'LevelAttribute | CalculatedLevelAttribute', required: true },
    { type: 'Date | string', required: false }, // from
    { type: 'Date | string', required: false }, // to
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.dateRelative': [
    { type: 'LevelAttribute | CalculatedLevelAttribute', required: true },
    { type: 'number', required: true }, // offset
    { type: 'number', required: true }, // count
    { type: 'Date | string', required: false }, // anchor
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.dateRelativeFrom': [
    { type: 'LevelAttribute | CalculatedLevelAttribute', required: true },
    { type: 'number', required: true }, // offset
    { type: 'number', required: true }, // count
    { type: 'Date | string', required: false }, // anchor
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.dateRelativeTo': [
    { type: 'LevelAttribute | CalculatedLevelAttribute', required: true },
    { type: 'number', required: true }, // offset
    { type: 'number', required: true }, // count
    { type: 'Date | string', required: false }, // anchor
    { type: 'BaseFilterConfig', required: false },
  ],
  // Date-measure filters: filter a date measure (e.g. max over a date) by members or a period
  'filterFactory.dateMeasureMembers': [
    { type: 'Measure', required: true },
    { type: 'LevelAttribute', required: true },
    { type: 'string[]', required: true },
    { type: 'MembersFilterConfig', required: false },
  ],
  'filterFactory.dateMeasureRelativeFrom': [
    { type: 'Measure', required: true },
    { type: 'LevelAttribute', required: true },
    { type: 'number', required: true }, // offset
    { type: 'number', required: true }, // count
    { type: 'Date | string', required: false }, // anchor
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.dateMeasureRelativeTo': [
    { type: 'Measure', required: true },
    { type: 'LevelAttribute', required: true },
    { type: 'number', required: true }, // offset
    { type: 'number', required: true }, // count
    { type: 'Date | string', required: false }, // anchor
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.thisYear': [
    { type: 'DateDimension', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.thisMonth': [
    { type: 'DateDimension', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.thisQuarter': [
    { type: 'DateDimension', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.today': [
    { type: 'DateDimension', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],

  // Measure filters
  'filterFactory.measureEquals': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureGreaterThan': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureGreaterThanOrEqual': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureLessThan': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureLessThanOrEqual': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureBetween': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true }, // valueA
    { type: 'number', required: true }, // valueB
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureBetweenNotEqual': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true }, // valueA
    { type: 'number', required: true }, // valueB
    { type: 'BaseFilterConfig', required: false },
  ],

  // Ranking filters
  'filterFactory.topRanking': [
    { type: 'Attribute', required: true },
    { type: 'Measure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.bottomRanking': [
    { type: 'Attribute', required: true },
    { type: 'Measure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureTopRanking': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],
  'filterFactory.measureBottomRanking': [
    { type: 'BaseMeasure', required: true },
    { type: 'number', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],

  // Advanced filters
  'filterFactory.cascading': [
    { type: 'Filter[]', required: true },
    { type: 'BaseFilterConfig', required: false },
  ],

  // Logic functions
  'filterFactory.logic.and': [
    { type: 'FilterRelationsNode', required: true },
    { type: 'FilterRelationsNode', required: true },
  ],
  'filterFactory.logic.or': [
    { type: 'FilterRelationsNode', required: true },
    { type: 'FilterRelationsNode', required: true },
  ],
};

/**
 * Utility functions for working with function schemas.
 */

/**
 * Get the schema for a specific function path.
 *
 * @param functionPath - Full factory path, for example `measureFactory.sum`.
 * @returns The positional argument schemas, or `undefined` if the function is not supported.
 */
export function getFunctionSchema(functionPath: string): ArgSchema[] | undefined {
  return FACTORY_FUNCTION_SCHEMAS[`${functionPath}`];
}

/**
 * Get required argument count for a function.
 *
 * @param functionPath - Full factory path, for example `measureFactory.sum`.
 * @returns The number of required arguments; `0` if the function is not supported.
 */
export function getRequiredArgCount(functionPath: string): number {
  const schema = getFunctionSchema(functionPath);
  return schema ? schema.filter((arg) => arg.required).length : 0;
}

/**
 * Get maximum argument count for a function.
 *
 * @param functionPath - Full factory path, for example `measureFactory.sum`.
 * @returns The total number of arguments; `0` if the function is not supported.
 */
export function getMaxArgCount(functionPath: string): number {
  const schema = getFunctionSchema(functionPath);
  return schema ? schema.length : 0;
}

/**
 * The `filterFactory` / `measureFactory` functions the JSON translators accept, each with its
 * positional argument schemas. A consumer that describes these functions to an LLM can check its
 * description against this list, so it offers no function the translators reject.
 *
 * @returns A read-only copy of the function registry, keyed by function path
 *   (e.g. `filterFactory.members`).
 * @sisenseInternal
 */
export function getFactoryFunctionSchemas(): Readonly<
  Record<string, readonly Readonly<ArgSchema>[]>
> {
  return Object.freeze(
    Object.fromEntries(
      Object.entries(FACTORY_FUNCTION_SCHEMAS).map(([path, schema]) => [
        path,
        Object.freeze(schema.map((arg) => Object.freeze({ ...arg }))),
      ]),
    ),
  );
}
