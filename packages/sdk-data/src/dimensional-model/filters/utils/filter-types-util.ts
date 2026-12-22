import { getSelectedConditionOption } from './condition-filter-util.js';
import { getCorrectTimeLevel } from './date-time-filter-util.js';
import type {
  AnyTypeFilterJaql,
  BackgroundFilterExtraProps,
  ConditionFilterJaql,
  FilterJaqlInternal,
  FilterJaqlWrapperWithType,
  FilterType,
  IncludeAllFilterJaql,
  PeriodFilterJaql,
  RangeFilterJaql,
  SpecificItemsFilterJaql,
} from './types.js';
import {
  ConditionFilterType,
  DatetimeLevel,
  DEFAULT_FILTER_JAQL_WRAPPER,
  FILTER_TYPES,
  FilterModalType,
  nonSupportedMinutesBuckets,
} from './types.js';

const isIncludeAllFilter = (filter: AnyTypeFilterJaql): boolean =>
  (filter as IncludeAllFilterJaql)?.all;

const getInnerPeriodFilter = (
  filter: PeriodFilterJaql,
): { count: number; offset: number; anchor?: string } => (filter.last ? filter.last : filter.next);

const isPeriodFilter = (filter: AnyTypeFilterJaql): boolean =>
  getInnerPeriodFilter(filter as PeriodFilterJaql)?.offset < 2;

/**
 * Type guard for checking if a filter JAQL selects specific members.
 *
 * @param filter - The filter JAQL to check.
 * @returns `true` when the filter has a `members` array, even an empty one.
 */
export const isSpecificItemsFilter = (
  filter: AnyTypeFilterJaql,
): filter is SpecificItemsFilterJaql => (filter as SpecificItemsFilterJaql)?.members?.length >= 0;

const isFromOrToDefined = (fromRange?: string | number, toRange?: string | number) =>
  (fromRange && typeof fromRange === 'string') || (toRange && typeof toRange === 'string');

const isFromAndToEmpty = (from?: string | number, to?: string | number) => from === '' && to === '';

const isDateRangeFilter = (filter: AnyTypeFilterJaql, dataType: FilterModalType): boolean => {
  const { from, to } = filter as RangeFilterJaql;

  if (dataType !== FilterModalType.DATE_TIME) return false;

  if (isFromOrToDefined(from, to)) return true;

  return isFromAndToEmpty(from, to);
};

/**
 * Exclusive Before/After date bounds. The backend requires `isAdvanced` (+ `custom`) on this
 * JAQL shape to persist it — same as Fusion's own custom-filter clause — which would otherwise
 * make `isAdvancedFilter` below misclassify it as FILTER_TYPES.ADVANCED (`->` CustomFilter) before
 * this check ever runs. Must also run ahead of the numeric fromNotEqual/toNotEqual condition
 * operators (GREATER_THAN/LESS_THAN), so this is gated strictly to datetime.
 *
 * @param filter - The filter JAQL to check.
 * @param dataType - The filter's data type; only `FilterModalType.DATE_TIME` can match.
 * @returns `true` for a datetime filter whose `fromNotEqual` or `toNotEqual` holds a date string.
 */
const isExclusiveDateBoundFilter = (
  filter: AnyTypeFilterJaql,
  dataType: FilterModalType,
): boolean => {
  if (dataType !== FilterModalType.DATE_TIME) return false;
  // fromNotEqual/toNotEqual are declared as `number` on ConditionFilterJaqlOptions (numeric
  // conditions); dates publish them as ISO strings, so read them loosely here rather than
  // widening the shared numeric type.
  const { fromNotEqual, toNotEqual } = filter as { fromNotEqual?: string; toNotEqual?: string };
  return !!isFromOrToDefined(fromNotEqual, toNotEqual);
};

/**
 * Checks whether a filter JAQL is a numeric range (both bounds set, not a `between` condition).
 *
 * @param filter - The filter JAQL to check.
 * @returns `true` when both `from` and `to` are defined and `isBetween` is not set.
 */
export const isNumericRangeFilter = (filter: AnyTypeFilterJaql): boolean => {
  const { from, to } = filter as RangeFilterJaql;

  return !!(from !== undefined && to !== undefined && !filter.isBetween);
};

/**
 * Type guard for checking if a filter JAQL is a condition filter.
 *
 * @param filter - The filter JAQL to check.
 * @returns `true` when {@link getSelectedConditionOption} recognizes a condition, i.e. it is not
 *   `ConditionFilterType.NONE`.
 */
export const isConditionFilter = (filter: AnyTypeFilterJaql): filter is ConditionFilterJaql =>
  getSelectedConditionOption(filter as ConditionFilterJaql) !== ConditionFilterType.NONE;

const isAdvancedFilter = (filter: AnyTypeFilterJaql): boolean =>
  Object.keys(filter).includes('isAdvanced');

/** Datetime level and minutes bucket of a filtered attribute. */
type FilterTimeData = {
  /** Datetime level of the filtered attribute. */
  level?: DatetimeLevel;
  /** Minutes bucket of the filtered attribute, used with the minutes level. */
  bucket?: string;
};

const isTimeLevelNotSupported = (timeData: FilterTimeData): boolean =>
  !!(
    timeData.level &&
    timeData.bucket &&
    timeData.level === DatetimeLevel.MINUTES &&
    nonSupportedMinutesBuckets.includes(timeData.bucket)
  );

const isInvalidFilter = (filter: AnyTypeFilterJaql): boolean =>
  filter.filterType === FILTER_TYPES.INVALID;

/**
 * Classifies a filter JAQL into one of the `FILTER_TYPES` used by the filter editor.
 *
 * Checks run in a fixed order, and the first match wins: an unsupported minutes bucket, exclusive
 * date bounds, advanced, include-all, period, specific items, date range, numeric range,
 * condition.
 *
 * @param filter - The filter JAQL to classify.
 * @param dataType - The data type of the filtered attribute; defaults to datetime.
 * @param timeData - The datetime `level` and minutes `bucket` of the filtered attribute, if any;
 *   an unsupported minutes bucket makes the filter advanced.
 * @returns The detected filter type, or `FILTER_TYPES.INVALID` when no type matches.
 */
export const getFilterType = (
  filter: AnyTypeFilterJaql,
  dataType = FilterModalType.DATE_TIME,
  timeData?: FilterTimeData,
): FilterType => {
  if (timeData && isTimeLevelNotSupported(timeData)) return FILTER_TYPES.ADVANCED;

  if (isExclusiveDateBoundFilter(filter, dataType)) return FILTER_TYPES.DATE_RANGE;
  if (isAdvancedFilter(filter)) return FILTER_TYPES.ADVANCED;
  if (isIncludeAllFilter(filter)) return FILTER_TYPES.INCLUDE_ALL;
  if (isPeriodFilter(filter)) return FILTER_TYPES.PERIOD;
  if (isSpecificItemsFilter(filter)) return FILTER_TYPES.SPECIFIC_ITEMS;
  if (isDateRangeFilter(filter, dataType)) return FILTER_TYPES.DATE_RANGE;
  if (isNumericRangeFilter(filter)) return FILTER_TYPES.NUMERIC_RANGE;
  if (isConditionFilter(filter)) return FILTER_TYPES.CONDITION;
  if (isInvalidFilter(filter)) return FILTER_TYPES.INVALID;

  return FILTER_TYPES.INVALID;
};

/**
 * Extracts Filter Type from Filter Jaql.
 *
 * @param jaql - Jaql.
 * @param dataType - Data type.
 * @returns A wrapper holding a copy of the JAQL's `filter` (or the default include-all filter when
 *   it has none) with its detected `filterType`; for datetime data also the normalized `level`.
 * @internal
 */
export const extractFilterTypeFromFilterJaql = (
  jaql: FilterJaqlInternal,
  dataType: FilterModalType,
): FilterJaqlWrapperWithType => {
  const { level: filterLevel, filter, bucket } = jaql;
  const filterFromJaql = filter || DEFAULT_FILTER_JAQL_WRAPPER.filter;

  const filterToReturn: FilterJaqlWrapperWithType = {
    filter: {
      ...filterFromJaql,
      filterType: getFilterType(filterFromJaql, dataType),
    },
  };

  if (dataType === FilterModalType.DATE_TIME) {
    const backgroundFilter = filterFromJaql as BackgroundFilterExtraProps;
    const level = backgroundFilter?.level || filterLevel;

    filterToReturn.level = getCorrectTimeLevel(level, bucket);
    filterToReturn.filter.filterType = getFilterType(filterFromJaql, dataType, { level, bucket });
  }

  return filterToReturn;
};
