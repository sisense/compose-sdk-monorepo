/*
 * Types
 */
import type { DimensionalCalculatedAttribute } from './attributes/attributes.js';
import type {
  ConditionFilterJaql,
  JaqlDataSource,
  JaqlDataSourceForDto,
} from './filters/utils/types.js';
import type { Attribute, DateDimension } from './interfaces.js';
import type { FunctionCall } from './parse-compose-code.js';

/**
 * @internal
 */
export type { ConditionFilterJaql, JaqlDataSource, JaqlDataSourceForDto };

/**
 * Different aggregation types.
 */
export const AggregationTypes = {
  /** Sum aggregation type. */
  Sum: 'sum',

  /** Average aggregation type. */
  Average: 'avg',

  /** Min aggregation type. */
  Min: 'min',

  /** Max aggregation type. */
  Max: 'max',

  /** Count aggregation type. */
  Count: 'count',

  /** Count distinct aggregation type. */
  CountDistinct: 'countDistinct',

  /** Median aggregation type. */
  Median: 'median',

  /** Variance aggregation type. */
  Variance: 'var',

  /** Standard deviation aggregation type. */
  StandardDeviation: 'stdev',

  /** Population standard deviation aggregation type. */
  StandardDeviationPop: 'stdevp',

  /** Population variance aggregation type. */
  VariancePop: 'varp',

  /** Mode (most frequent value) aggregation type. */
  Mode: 'mode',
} as const;

/**
 * @internal
 */
export type AggregationType = (typeof AggregationTypes)[keyof typeof AggregationTypes];

/**
 * Different sort types.
 */
export enum Sort {
  /** No sort definition. */
  None,

  /** Sort Ascending. */
  Ascending,

  /** Sort Descending. */
  Descending,
}

/**
 * JAQL `type` value that marks a calculated dimension (a formula-based attribute).
 *
 * Emitted by {@link DimensionalCalculatedAttribute} and recognized when parsing JAQL.
 *
 * @internal
 */
export const CALCULATED_DIMENSION_JAQL_TYPE = 'calculated_dimension';

/**
 * Result data type of a calculated attribute's formula.
 */
export type CalculatedAttributeDataType = 'text' | 'numeric' | 'datetime';

/**
 * Every {@link CalculatedAttributeDataType} value.
 *
 * @internal
 */
export const CALCULATED_ATTRIBUTE_DATA_TYPES: readonly CalculatedAttributeDataType[] = [
  'text',
  'numeric',
  'datetime',
];

/**
 * Tells whether a value is a {@link CalculatedAttributeDataType}.
 *
 * @param value - Any value, such as a JAQL `datatype`.
 * @returns True when the value is a calculated attribute data type.
 * @internal
 */
export const isCalculatedAttributeDataType = (
  value: unknown,
): value is CalculatedAttributeDataType =>
  CALCULATED_ATTRIBUTE_DATA_TYPES.some((type) => type === value);

/**
 * Date level of a `datetime` calculated attribute: the same levels a date dimension offers
 * (for example `DM.Commerce.Date.Months`).
 *
 * The `Agg*` levels group by the time of day across all dates (hours or minutes of day).
 * Support for `Seconds` depends on the data source, as it does for a date dimension.
 * Filters do not support the `Hours`, `MinutesRoundTo30`, `MinutesRoundTo15`, `Minutes` and
 * `Seconds` levels, as for a date dimension.
 */
export type CalculatedAttributeDateLevel =
  | 'Years'
  | 'Quarters'
  | 'Months'
  | 'Weeks'
  | 'Days'
  | 'Hours'
  | 'MinutesRoundTo30'
  | 'MinutesRoundTo15'
  | 'Minutes'
  | 'Seconds'
  | 'AggHours'
  | 'AggMinutesRoundTo30'
  | 'AggMinutesRoundTo15'
  | 'AggMinutesRoundTo1';

/**
 * Every {@link CalculatedAttributeDateLevel} value.
 *
 * @internal
 */
export const CALCULATED_ATTRIBUTE_DATE_LEVELS: readonly CalculatedAttributeDateLevel[] = [
  'Years',
  'Quarters',
  'Months',
  'Weeks',
  'Days',
  'Hours',
  'MinutesRoundTo30',
  'MinutesRoundTo15',
  'Minutes',
  'Seconds',
  'AggHours',
  'AggMinutesRoundTo30',
  'AggMinutesRoundTo15',
  'AggMinutesRoundTo1',
];

/**
 * Tells whether a value is a {@link CalculatedAttributeDateLevel}.
 *
 * @param value - Any value, such as a granularity.
 * @returns True when the value is a calculated attribute date level.
 * @internal
 */
export const isCalculatedAttributeDateLevel = (
  value: unknown,
): value is CalculatedAttributeDateLevel =>
  CALCULATED_ATTRIBUTE_DATE_LEVELS.some((level) => level === value);

/**
 * The fields the {@link MetadataTypes} checks read from an object.
 */
type MetadataObjectLike = {
  __serializable?: unknown;
  expression?: unknown;
  formula?: unknown;
  context?: unknown;
  type?: unknown;
  jaql?: MetadataObjectLike;
  agg?: unknown;
  aggregation?: unknown;
  attribute?: unknown;
  dim?: unknown;
  level?: unknown;
};

/**
 * Different metadata types.
 *
 * @internal
 */
export const MetadataTypes = {
  Measure: 'measure',
  MeasureTemplate: 'measuretemplate',
  BaseMeasure: 'basemeasure',
  CalculatedMeasure: 'calculatedmeasure',

  Dimension: 'dimension',
  DateDimension: 'datedimension',
  TextDimension: 'textdimension',
  NumericDimension: 'numericdimension',

  DateLevel: 'datelevel',
  Attribute: 'attribute',
  TextAttribute: 'text-attribute',
  NumericAttribute: 'numeric-attribute',
  CalculatedAttribute: 'calculatedattribute',

  Filter: 'filter',
  DimensionFilter: 'dimensionfilter',
  MeasureFilter: 'measurefilter',

  /**
   * Checks whether the given object or type is a metadata element.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a metadata element.
   */
  isMetadata(o: unknown) {
    return (
      MetadataTypes.isMeasure(o) ||
      MetadataTypes.isDimension(o) ||
      MetadataTypes.isAttribute(o) ||
      MetadataTypes.isFilter(o)
    );
  },

  /**
   * Checks whether the given object or type is a measure template.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a measure template.
   */
  isMeasureTemplate(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return type.toLowerCase() === MetadataTypes.MeasureTemplate;
    }

    const obj = o as MetadataObjectLike;
    return (
      obj.agg === '*' ||
      obj.aggregation === '*' ||
      (typeof obj.type === 'string' && obj.type.toLowerCase() === MetadataTypes.MeasureTemplate)
    );
  },

  /**
   * Checks whether the given object or type is a base measure.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a base measure.
   */
  isBaseMeasure(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return type.toLowerCase() === MetadataTypes.BaseMeasure;
    }

    const obj = o as MetadataObjectLike;
    // JaqlElement doesn't have property attribute. Check for jaql, dim, or expression instead
    return (
      Boolean(obj.agg || obj.aggregation) &&
      Boolean(obj.attribute || obj.jaql || obj.dim || obj.expression) &&
      !this.isMeasureTemplate(o)
    );
  },

  /**
   * Checks whether the given object or type is a measure - of any type.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a measure - of any type.
   */
  isMeasure(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return (
        type.toLowerCase() === MetadataTypes.Measure ||
        type.toLowerCase() === MetadataTypes.BaseMeasure ||
        type.toLowerCase() === MetadataTypes.MeasureTemplate ||
        type.toLowerCase() === MetadataTypes.CalculatedMeasure
      );
    }

    return this.isBaseMeasure(o) || this.isCalculatedMeasure(o) || this.isMeasureTemplate(o);
  },

  /**
   * Checks whether the given object or type is a calculated measure.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a calculated measure.
   */
  isCalculatedMeasure(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return type.toLowerCase() === MetadataTypes.CalculatedMeasure;
    }

    const obj = o as MetadataObjectLike;
    // A calculated dimension shares the `formula` + `context` shape with a calculated
    // measure, so it must be explicitly excluded here to avoid being treated as a measure.
    return (
      Boolean((obj.expression || obj.formula) && obj.context) && !this.isCalculatedAttribute(o)
    );
  },

  /**
   * Checks whether the given object or type is a calculated attribute (a calculated dimension).
   *
   * A calculated attribute is a formula-based {@link Attribute}: it carries a `formula` and a
   * `context` like a calculated measure, but is consumed as a dimension and emits
   * `type: "calculated_dimension"` in its JAQL.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a calculated attribute.
   */
  isCalculatedAttribute(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o.toLowerCase();
      return type === MetadataTypes.CalculatedAttribute || type === CALCULATED_DIMENSION_JAQL_TYPE;
    }

    const obj = o as MetadataObjectLike;
    // CSDK instance (or its serialized form, which also carries `__serializable`), with or
    // without a date level
    if (
      obj.__serializable === 'DimensionalCalculatedAttribute' ||
      obj.__serializable === 'DimensionalCalculatedLevelAttribute'
    ) {
      return true;
    }

    // Raw JAQL form: { type: 'calculated_dimension', formula, context }, optionally wrapped in { jaql }
    const jaql = obj.jaql ?? obj;
    return (
      (jaql?.type === CALCULATED_DIMENSION_JAQL_TYPE ||
        jaql?.type === MetadataTypes.CalculatedAttribute) &&
      Boolean((jaql.expression || jaql.formula) && jaql.context)
    );
  },

  /**
   * Checks whether the given object or type is a date dimension.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a date dimension.
   */
  isDateDimension(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return type.toLowerCase() === MetadataTypes.DateDimension;
    }

    const obj = o as MetadataObjectLike;
    return Boolean(obj.dim || obj.expression) && Boolean(obj.level);
  },

  /**
   * Checks whether the given object or type is a text dimension.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a text dimension.
   */
  isTextDimension(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return type.toLowerCase() === MetadataTypes.TextDimension;
    }

    return false;
  },

  /**
   * Checks whether the given object or type is a numeric dimension.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a numeric dimension.
   */
  isNumericDimension(o: unknown): boolean {
    if (!o) {
      return false;
    }

    if (typeof o === 'string') {
      const type = o;
      return type.toLowerCase() === MetadataTypes.NumericDimension;
    }

    return false;
  },

  /**
   * Checks whether the given object or type is a dimension - of any type.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a dimension - of any type.
   */
  isDimension(o: unknown): boolean {
    if (o && typeof o === 'object') {
      o = 'type' in o ? o.type : undefined;
    }

    if (typeof o === 'string') {
      const type = o;
      return (
        type.toLowerCase() === MetadataTypes.DateDimension ||
        type.toLowerCase() === MetadataTypes.Dimension ||
        type.toLowerCase() === MetadataTypes.TextDimension ||
        type.toLowerCase() === MetadataTypes.NumericDimension
      );
    }
    return false;
  },

  /**
   * Checks whether the given object or type is an attribute - of any type.
   *
   * @param o - Object to check.
   * @returns True if the object or type is an attribute - of any type.
   */
  isAttribute(o: unknown): o is Attribute {
    if (typeof o === 'string') {
      const type = o;
      return (
        type.toLowerCase() === MetadataTypes.Attribute ||
        type.toLowerCase() === MetadataTypes.TextAttribute ||
        type.toLowerCase() === MetadataTypes.NumericAttribute ||
        type.toLowerCase() === MetadataTypes.CalculatedAttribute ||
        type.toLowerCase() === MetadataTypes.DateLevel
      );
    }

    if (o) {
      const { type } = o as MetadataObjectLike;
      if (type) {
        return this.isAttribute(type);
      }
    }

    return false;
  },

  /**
   * Checks whether the given object or type is a filter.
   *
   * @param o - Object to check.
   * @returns True if the object or type is a filter.
   */
  isFilter(o: unknown): boolean {
    if (o && typeof o === 'object') {
      o = 'type' in o ? o.type : undefined;
    }

    if (typeof o === 'string') {
      const type = o;
      return (
        type.toLowerCase() === MetadataTypes.Filter ||
        type.toLowerCase() === MetadataTypes.DimensionFilter ||
        type.toLowerCase() === MetadataTypes.MeasureFilter
      );
    }

    return false;
  },
};
/**
 * Levels for {@link DateDimension}.
 */
export const DateLevels = {
  Years: 'Years',
  Quarters: 'Quarters',
  Months: 'Months',
  Weeks: 'Weeks',
  Days: 'Days',
  Hours: 'Hours',
  MinutesRoundTo30: 'MinutesRoundTo30',
  MinutesRoundTo15: 'MinutesRoundTo15',
  Minutes: 'Minutes',
  Seconds: 'Seconds',

  AggHours: 'AggHours',
  AggMinutesRoundTo30: 'AggMinutesRoundTo30',
  AggMinutesRoundTo15: 'AggMinutesRoundTo15',
  AggMinutesRoundTo1: 'AggMinutesRoundTo1',

  /**
   * Groups by the **week-of-year ordinal** (1–53), collapsing across years — e.g. all
   * "week 5" values across every year are grouped together. Emitted as the JAQL
   * `dateTimePart` field (a date-*part* extraction).
   *
   * Differs from {@link DateLevels.Weeks}, which truncates to each distinct calendar week
   * on the timeline (e.g. the week of 2024-01-01, then 2024-01-08, …) and is emitted as a
   * `level`.
   *
   * @beta
   * @remarks
   * Requires an Analytical Engine that supports date-part grouping (the
   * `TIME_HANDLING_ENHANCEMENT` feature, i.e. the `dateTimePart` JAQL property).
   * Older Fusion / AE versions reject it.
   */
  WeekOfYear: 'WeekOfYear',

  /**
   * Lists every supported date level.
   *
   * @returns All date level names, date and time levels alike, including `WeekOfYear`.
   * @internal
   */
  get all(): string[] {
    return [
      DateLevels.Years,
      DateLevels.Quarters,
      DateLevels.Months,
      DateLevels.Weeks,
      DateLevels.Days,
      DateLevels.Hours,
      DateLevels.MinutesRoundTo30,
      DateLevels.MinutesRoundTo15,
      DateLevels.Minutes,
      DateLevels.Seconds,
      DateLevels.AggHours,
      DateLevels.AggMinutesRoundTo30,
      DateLevels.AggMinutesRoundTo15,
      DateLevels.AggMinutesRoundTo1,
      DateLevels.WeekOfYear,
    ];
  },

  /**
   * Lists the date levels that group by calendar date, with no time-of-day part.
   *
   * @returns The levels from years down to days, plus `WeekOfYear`.
   * @internal
   */
  get dateOnly(): string[] {
    return [
      DateLevels.Years,
      DateLevels.Quarters,
      DateLevels.Months,
      DateLevels.Weeks,
      DateLevels.Days,
      DateLevels.WeekOfYear,
    ];
  },

  /**
   * Lists the date levels that group by time of day.
   *
   * @returns The hour, minute and second levels, including the aggregated (`Agg*`) ones.
   * @internal
   */
  get timeOnly(): string[] {
    return [
      DateLevels.Hours,
      DateLevels.MinutesRoundTo30,
      DateLevels.MinutesRoundTo15,
      DateLevels.Minutes,
      DateLevels.Seconds,
      DateLevels.AggHours,
      DateLevels.AggMinutesRoundTo30,
      DateLevels.AggMinutesRoundTo15,
      DateLevels.AggMinutesRoundTo1,
    ];
  },
} as const;

/** @internal */
export type DateLevel = Exclude<
  (typeof DateLevels)[keyof typeof DateLevels],
  typeof DateLevels.all
>;

/** @internal */
export enum DataType {
  TEXT = 'text',
  NUMERIC = 'numeric',
  DATETIME = 'datetime',
}

/** @internal */
export enum JaqlSortDirection {
  ASC = 'asc',
  DESC = 'desc',
}

/** @internal */
export type Jaql = BaseJaql | FormulaJaql | FilterJaql | PivotJaql;

/** @internal */
export type PivotJaql = (BaseJaql | FormulaJaql) & {
  sortDetails?: {
    dir: JaqlSortDirection;
    field: number;
    measurePath?: Record<string, string> | null;
  };
  subtotalAgg?: 'sum' | 'min' | 'max' | 'avg' | 'median';
};

/** @internal */
export type BaseJaql = {
  agg?: string;
  datatype: `${DataType}`;
  dim: string;
  table: string;
  column: string;
  datasource?: JaqlDataSource;
  title: string;
  level?: 'years' | 'quarters' | 'months' | 'weeks' | 'minutes' | 'days';
  /** Date-part extraction (engine DateTimeLevelPartFunction); value is a lowercase Level token, e.g. 'weeks' = week-of-year. Mutually exclusive with `level`. */
  dateTimePart?:
    | 'years'
    | 'quarters'
    | 'months'
    | 'weeks'
    | 'days'
    | 'hours'
    | 'minutes'
    | 'seconds';
  sort?: `${JaqlSortDirection}`;
  in?: {
    selected?: {
      jaql: FilterJaql;
    };
  };
  indexed?: boolean;
  merged?: boolean;
  panel?: 'rows' | 'columns';
};

/** @internal */
export type FormulaID = string;

/** @internal */
export type FormulaContext = BaseJaql | FormulaJaql | FilterJaql;

/** @internal */
export type FormulaJaql = {
  type?: 'measure' | typeof CALCULATED_DIMENSION_JAQL_TYPE;
  sort?: JaqlSortDirection;
  title: string;
  formula: string;
  context?: Record<FormulaID, FormulaContext>;
  datasource?: JaqlDataSource;
  description?: string;
  /** Stamped by Fusion at save time. When present, it says the formula answers with a date. */
  datatype?: string;
};

/** @internal */
export type BaseFilterJaql =
  | IncludeAllFilterJaql
  | IncludeMembersFilterJaql
  | ExcludeMembersFilterJaql
  | NumericFilterJaql
  | ConditionFilterJaql
  | AndFilterJaql<NumericFilterJaql | ConditionFilterJaql>
  | OrFilterJaql<NumericFilterJaql | ConditionFilterJaql>;

/** @internal */
export type BackgroundFilterJaql = BaseFilterJaql & {
  level?: 'string';
};

/** @internal */
export type IncludeAllFilterJaql = {
  all: true;
};

/** @internal */
export type IncludeMembersFilterJaql = {
  members: string[];
  multiSelection?: boolean;
};

/** @internal */
export type ExcludeMembersFilterJaql = {
  exclude: {
    members: string[];
  };
  multiSelection?: boolean;
};

/** @internal */
export type TurnOffMembersFilterJaql = ExcludeMembersFilterJaql & {
  turnedOff: boolean;
};

/** @internal */
export type FilterJaql = BaseJaql & {
  /** Whether the dashboard filter tile is collapsed, as saved by Fusion. */
  collapsed?: boolean;
  filter: BaseFilterJaql & {
    filter?: BackgroundFilterJaql | TurnOffMembersFilterJaql;
  };
};

type NumericFilterValue = number | FormulaJaql;

/** @internal */
export type NumericFilterJaql = {
  equals?: NumericFilterValue;
  doesntEqual?: NumericFilterValue;
  toNotEqual?: NumericFilterValue;
  to?: NumericFilterValue;
  fromNotEqual?: NumericFilterValue;
  from?: NumericFilterValue;
  '='?: NumericFilterValue;
  '<'?: NumericFilterValue;
  '>'?: NumericFilterValue;
  '>='?: NumericFilterValue;
  '<='?: NumericFilterValue;
};

type AndFilterJaql<FilterItem> = {
  and: FilterItem[];
};

/** @internal */
export type OrFilterJaql<FilterItem> = {
  or: FilterItem[];
};

/**
 * Abstract object with any unknown values.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type AnyObject = Record<string, any>;

/**
 * JSON Value.
 *
 * Includes {@link FunctionCall} trees produced by compose-code parsing (serializable NLQ/query JSON).
 *
 * @internal
 */
export type JSONValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | JSONArray
  | JSONObject
  | FunctionCall;

/**
 * JSON Array.
 *
 * @internal
 */
export interface JSONArray extends Array<JSONValue> {}

/**
 * JSON Object.
 *
 * @internal
 */
export interface JSONObject {
  [key: string]: JSONValue;
}

/**
 * @internal
 */
interface DecimalAbbreviations {
  k: boolean;
  m: boolean;
  b: boolean;
  t: boolean;
}
/**
 * @internal
 */
export enum CurrencyPosition {
  PRE = 'pre',
  POST = 'post',
}

/**
 * @internal
 */
export type NumericMask = {
  isdefault?: boolean;
  abbreviations?: DecimalAbbreviations;
  decimals?: 'auto' | number | string;
  currency?: { symbol: string; position: CurrencyPosition };
  percent?: boolean;
  number?: { separated: boolean };
  separated?: boolean;
  type?: string;
};

/**
 * @internal
 */
export type DatetimeMask = {
  isdefault?: boolean;
  years: string;
  quarters: string;
  months: string;
  weeks: string;
  minutes: string;
  days: string;
  type: string;
  dateAndTime?: string;
};

/**
 * @internal
 */
export type MetadataItem = {
  instanceid?: string;
  measure?: MetadataItemJaql;
  jaql: MetadataItemJaql;
  panel?: string;
  isScope?: boolean;
  members?: string[];
  format?: {
    mask?: Partial<DatetimeMask> | Partial<NumericMask>;
    number?: string;
    /* PIVOT OPTIONS START */
    subtotal?: boolean;
    width?: number;
    databars?: boolean;
    color?: {
      type: string;
      color?: string;
      conditions?: Array<{
        color: string;
        operator: string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
        expression: string | Record<string, any>;
      }>;
    };
  };
  field?: {
    id?: string;
    index?: number;
  };
  /* PIVOT OPTIONS END */
  filter?: MetadataItem;
  exclude?: MetadataItem;
  by?: MetadataItemJaql;
  level?: string;
  anchor?: string;

  from?: string;
  to?: string;
};

/**
 * @internal
 */
export type VagueMetadataItem = Omit<MetadataItem, 'json'> & {
  json?: MetadataItem;
};

/**
 * @internal
 */
export type MetadataItemJaql = {
  dim?: string;
  agg?: string;
  datatype?: string;
  table?: string;
  column?: string;
  level?: string;
  dateTimeLevel?: string;
  dateTimePart?: string;
  bucket?: string;
  sort?: string;
  in?: {
    selected: {
      jaql: MetadataItemJaql;
    };
  };
  title?: string;
  type?: string;
  formula?: string;
  context?: {
    [itemId: string]: MetadataItemJaql;
  };
  filter?: MetadataItem;
  sortDetails?: {
    dir: string;
    field?: number;
    measurePath?: Record<number, string | number>;
    sortingLastDimension?: boolean;
    initialized?: boolean;
  };
  // to support dashboard of multi sources
  datasource?: JaqlDataSource;
};

/**
 * Legacy Fusion data structure to describe a column (attribute) in a data source.
 * Better use {@link Attribute} instead if possible.
 * @internal
 */
export type DataSourceField = {
  column: string;
  dimtype: string;
  id: string;
  indexed: boolean;
  merged: boolean;
  table: string;
  tableTitle?: null | string;
  title: string;
  type: string;
  description?: null | string;
  tableDescription?: null | string;
};

/**
 * @internal
 */
export type DataSourceSchema = {
  title: string;
  type: 'extract' | 'live';
} & AnyObject;

/**
 * @internal
 */
export type DataSourceMetadata = {
  /** Identity name of the data source, used for queries and matching. */
  title: string;
  fullname: string;
  live: boolean;
  /**
   * User-visible label of the data source. Display only.
   * Absent on Sisense versions that do not support renaming data models.
   */
  displayName?: string | null;
};
