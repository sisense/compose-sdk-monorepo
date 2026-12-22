import type { FormulaContext, FormulaJaql } from '../../types.js';

type RequireOnlyOne<T, Keys extends keyof T = keyof T> = Pick<T, Exclude<keyof T, Keys>> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & Partial<Record<Exclude<Keys, K>, undefined>>;
  }[Keys];

/**
 * Formula context of a filter JAQL, mapping each bracketed context key to the JAQL it references:
 * a column, a formula or a filtered column, as in the context of a formula measure.
 */
export type JaqlContext = Record<string, FormulaContext>;

/** Identifier string, such as the address of a JAQL data source. */
export type Id = string;

/**
 * Data source as specified in the jaql.
 *
 * @internal
 */
export type JaqlDataSource = {
  address?: Id;
  database?: string;
  id?: string;
  title: string;
  live?: boolean;
  fullname?: string;
  lastBuildTime?: string;
  revisionId?: string;
  type?: 'live' | 'elasticube';
};

/**
 * Data source as specified in the jaql
 * but with required filelds.
 *
 * @internal
 */
export type JaqlDataSourceForDto = JaqlDataSource & { id: string; address?: string };

/**
 * Filter kinds that apply to any data type, as classified from a filter JAQL.
 */
export enum GeneralFilterType {
  INCLUDE_ALL = 'INCLUDE_ALL',
  ADVANCED = 'ADVANCED',
  INVALID = 'INVALID',
  CONDITION = 'CONDITION',
  SPECIFIC_ITEMS = 'SPECIFIC_ITEMS',
}

/** Filter kinds that apply only to date-time attributes. */
export enum DateTimeFilterType {
  PERIOD = 'PERIOD',
  DATE_RANGE = 'DATE_RANGE',
}

/** Filter kinds that apply only to numeric attributes. */
export enum NumericFilterType {
  NUMERIC_RANGE = 'NUMERIC_RANGE',
}

/** Any filter kind a filter JAQL can be classified as. */
export type FilterType = GeneralFilterType | DateTimeFilterType | NumericFilterType;

/**
 * Properties shared by every filter JAQL shape, including the classified `filterType`.
 */
export interface BaseFilterJaql {
  filterType?: FilterType;
  custom?: boolean;
  isAdvanced?: boolean;
  rankingMessage?: string;
  isBetween?: boolean;
  isEmpty?: boolean;
}

/** JAQL of a filter that includes all members (no filtering). */
export interface IncludeAllFilterJaql extends BaseFilterJaql {
  all: boolean;
}

/**
 * Relative period window: `count` periods, shifted by `offset` periods from the `anchor` date
 * (today when omitted).
 */
export type PeriodFilterDetails = { count: number; offset: number; anchor?: string };
/** All options of a relative period filter JAQL, before restricting it to one direction. */
export interface PeriodFilterJaqlOptions extends BaseFilterJaql {
  last: PeriodFilterDetails;
  next: PeriodFilterDetails;
  multiSelection?: boolean;
  // an indicator when 'This' period is not selected
  // as no jaql property is defined for 'last + current period'
  isNotCurrentPeriod?: boolean;
}
/**
 * JAQL of a relative period filter, which sets exactly one of `last` or `next`.
 */
export type PeriodFilterJaql = RequireOnlyOne<PeriodFilterJaqlOptions, 'last' | 'next'>;

/** JAQL of a range filter. Its `from` and `to` bounds (dates or numbers) are both optional. */
export interface RangeFilterJaql extends BaseFilterJaql {
  from?: string | number;
  to?: string | number;
  multiSelection?: boolean;
}

/** JAQL of a custom formula, optionally with the context its bracketed keys reference. */
export type CustomFormulaJaql =
  | (FormulaJaql & { context?: FormulaJaql | FormulaContext })
  | FormulaContext;

/**
 * JAQL of the measure a ranking (`top` / `bottom`) condition filter ranks members by.
 */
export type RankingFilterJaql = {
  agg: string;
  column: string;
  datatype: string;
  dim: string;
  level?: string;
  merged?: boolean;
  table: string;
};

/**
 * JAQL of an explicit member selection, with optional excluded members and a turned-off flag.
 */
export type FilterMultiSelectJaql = {
  explicit?: boolean;
  multiSelection: boolean;
  members: string[];
  isCondition?: boolean;
  filter?: {
    turnedOff?: boolean;
    exclude?: { members?: string[] };
  };
};

/** JAQL combining several condition filters with `or` / `and`. */
export type FilterMultipleConditionJaql = { or: ConditionFilterJaql[]; and: ConditionFilterJaql[] };

/**
 * All options a condition filter JAQL can carry, before restricting it to a single condition.
 */
export type ConditionFilterJaqlOptions = BaseFilterJaql & {
  top: number;
  bottom: number;
  exclude: { members?: string[]; from?: number; to?: number };
  startsWith: string;
  doesntStartWith: string;
  endsWith: string;
  doesntEndWith: string;
  doesntContain: string;
  equals: number | string;
  doesntEqual: number | string;
  to: number;
  toNotEqual: number;
  from: number;
  fromNotEqual: number;
  contains: string;
  by?: RankingFilterJaql;
  rankingMessage?: string;
} & Partial<FilterMultiSelectJaql> &
  Partial<PeriodFilterJaql> &
  Partial<RangeFilterJaql> &
  Partial<FilterMultipleConditionJaql>;

/**
 * JAQL of a condition filter, such as a ranking (`top` / `bottom`) or text condition.
 *
 * @internal
 */
export type ConditionFilterJaql = RequireOnlyOne<
  ConditionFilterJaqlOptions,
  | 'top'
  | 'bottom'
  | 'exclude'
  | 'last'
  | 'next'
  | 'contains'
  | 'equals'
  | 'doesntEqual'
  | 'to'
  | 'toNotEqual'
  | 'from'
  | 'fromNotEqual'
  | 'startsWith'
  | 'doesntStartWith'
  | 'endsWith'
  | 'doesntEndWith'
  | 'doesntContain'
  | 'or'
  | 'and'
>;

/** JAQL of a filter whose shape could not be classified. */
export type InvalidTypeFilterJaql = BaseFilterJaql;

/** JAQL of a filter that selects specific members. */
export type SpecificItemsFilterJaql = BaseFilterJaql & FilterMultiSelectJaql;

/** Any of the filter JAQL shapes nested under the `filter` property of a JAQL. */
export type AnyTypeFilterJaql =
  | IncludeAllFilterJaql
  | PeriodFilterJaql
  | RangeFilterJaql
  | ConditionFilterJaql
  | InvalidTypeFilterJaql
  | SpecificItemsFilterJaql;

/** Granularity level of a date-time attribute in a filter JAQL. */
export enum DatetimeLevel {
  YEARS = 'years',
  QUARTERS = 'quarters',
  MONTHS = 'months',
  WEEKS = 'weeks',
  DAYS = 'days',
  HOURS = 'hours',
  MINUTES = 'minutes',
}

/**
 * JAQL of a filter as stored in a widget or dashboard: the target column and its nested `filter`.
 */
export type FilterJaqlInternal = {
  title: string;
  column: string;
  datasource?: JaqlDataSource;
  datatype: string;
  dim: string;
  dimension?: string;
  fiscal?: string;
  firstday?: string;
  merged?: boolean;
  table?: string;
  filter?: AnyTypeFilterJaql;
  level?: DatetimeLevel;
  locale?: string;
  bucket?: string;
  collapsed?: boolean;
  isDashboardFilter?: boolean;
  formula?: string;
  context?: JaqlContext;
  agg?: string;
};

/**
 * Data type of the filtered attribute, which decides how an ambiguous filter JAQL is classified.
 */
export enum FilterModalType {
  DATE_TIME = 'datetime',
  NUMERIC = 'numeric',
  TEXT = 'text',
}

/** Extra properties a background filter JAQL can carry next to its filter shape. */
export type BackgroundFilterExtraProps = { level?: DatetimeLevel; turnedOff?: boolean };

/** Wrapper holding the filter JAQL of a background filter. */
export type BackgroundFilter = {
  filter?: AnyTypeFilterJaql & BackgroundFilterExtraProps;
};

/**
 * A filter JAQL with an optional classified `filterType`, plus a date filter's date-time level.
 */
export type FilterJaqlWrapperWithType = {
  filter: AnyTypeFilterJaql & BackgroundFilter;
  level?: DatetimeLevel;
  agg?: string;
};

/**
 * Minute bucket sizes that have no matching filter UI; a minutes-level filter using one is
 * classified as an advanced filter.
 */
export const nonSupportedMinutesBuckets = ['1', '30'];

/** All filter kinds, merged from the general, date-time and numeric enums. */
export const FILTER_TYPES = {
  ...GeneralFilterType,
  ...DateTimeFilterType,
  ...NumericFilterType,
};

/** Maps each filter kind that has a dedicated JAQL shape to that shape. */
export type FilterJaqlByTypeMap = {
  [FILTER_TYPES.INCLUDE_ALL]: IncludeAllFilterJaql;
  [FILTER_TYPES.PERIOD]: PeriodFilterJaql;
  [FILTER_TYPES.DATE_RANGE]: RangeFilterJaql;
  [FILTER_TYPES.NUMERIC_RANGE]: RangeFilterJaql;
  [FILTER_TYPES.CONDITION]: ConditionFilterJaql;
  [FILTER_TYPES.SPECIFIC_ITEMS]: SpecificItemsFilterJaql;
};

/** Default JAQL for each filter kind in {@link FilterJaqlByTypeMap}. */
export const DEFAULT_FILTER_JAQL_BY_TYPE_MAP: FilterJaqlByTypeMap = {
  [FILTER_TYPES.INCLUDE_ALL]: {
    all: true,
    filterType: FILTER_TYPES.INCLUDE_ALL,
  },
  [FILTER_TYPES.PERIOD]: {
    last: { count: 1, offset: 1 },
    isNotCurrentPeriod: true,
    filterType: FILTER_TYPES.PERIOD,
  },
  [FILTER_TYPES.DATE_RANGE]: {
    filterType: FILTER_TYPES.DATE_RANGE,
  },
  [FILTER_TYPES.NUMERIC_RANGE]: {
    filterType: FILTER_TYPES.NUMERIC_RANGE,
  },
  [FILTER_TYPES.CONDITION]: {
    explicit: false,
    multiSelection: true,
    exclude: { members: [] },
    filterType: FILTER_TYPES.CONDITION,
  },
  [FILTER_TYPES.SPECIFIC_ITEMS]: {
    explicit: true,
    multiSelection: true,
    members: [],
    filterType: FILTER_TYPES.SPECIFIC_ITEMS,
  },
};

/**
 * Fallback used when a filter JAQL has no nested `filter`: include all members, at the years level.
 */
export const DEFAULT_FILTER_JAQL_WRAPPER: FilterJaqlWrapperWithType = {
  filter: DEFAULT_FILTER_JAQL_BY_TYPE_MAP.INCLUDE_ALL,
  level: DatetimeLevel.YEARS,
};

/**
 * Condition operator detected on a condition filter JAQL. Most values are the JAQL key that
 * carries the operand; `NONE` means no condition was detected.
 */
export enum ConditionFilterType {
  IS = 'members',
  IS_NOT = 'exclude',
  IS_WITHIN = 'isWithin',
  TOP = 'top',
  BOTTOM = 'bottom',
  AFTER = 'after',
  BEFORE = 'before',
  STARTS_WITH = 'startsWith',
  DOESNT_START_WITH = 'doesntStartWith',
  ENDS_WITH = 'endsWith',
  DOESNT_END_WITH = 'doesntEndWith',
  CONTAINS = 'contains',
  DOESNT_CONTAIN = 'doesntContain',
  EQUALS = 'equals',
  DOESNT_EQUAL = 'doesntEqual',
  IS_EMPTY = 'isEmpty',
  IS_NOT_EMPTY = 'isNotEmpty',
  GREATER_THAN = 'fromNotEqual',
  GREATER_THAN_OR_EQUAL = 'from',
  LESS_THAN = 'toNotEqual',
  LESS_THAN_OR_EQUAL = 'to',
  BETWEEN = 'between',
  BETWEEN_NOT_EQUAL = 'betweenNotEqual',
  IS_NOT_BETWEEN = 'isNotBetween',
  MULTIPLE_CONDITION = 'multipleCondition',
  NONE = 'none',
}
