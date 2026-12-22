import type { FilterJaql } from '../../types.js';
import { getSelectedConditionOption } from './condition-filter-util.js';
import { isConditionFilter, isSpecificItemsFilter } from './filter-types-util.js';
import type { ConditionFilterJaql, FilterJaqlInternal, SpecificItemsFilterJaql } from './types.js';
import { ConditionFilterType } from './types.js';

type FilterMatcher = (value?: string | number) => boolean;
type Formatter = (value?: string | number) => string | undefined;

const defaultFormatter: Formatter = (value?: string | number) => {
  if (value === undefined) {
    return undefined;
  }
  return `${value}`;
};
const defaultDatetimeFormatter: Formatter = (value?: string | number) => {
  if (value === undefined) {
    return undefined;
  }
  const asDate = new Date(value);
  /* Not every value reaching a datetime matcher is a date. A pivot on a date dimension
     asks it about each header cell, and a subtotal caption ("Q1 2010 Total") is not
     parseable — `toISOString()` throws `RangeError: Invalid time value` on those, taking
     the whole render down with it. Falling back to the raw value keeps the matcher's one
     job intact: an unparseable cell does not equal an ISO member, so it does not match. */
  return Number.isNaN(asDate.getTime()) ? `${value}` : asDate.toISOString();
};
const defaultMatcher = () => false;

function createCombinedFilterMatcher(
  createFilterMatcherFn: (f: FilterJaqlInternal) => FilterMatcher,
  filterJaql: FilterJaqlInternal,
): FilterMatcher {
  const filter = filterJaql.filter as
    | { or: ConditionFilterJaql[] }
    | { and: ConditionFilterJaql[] };

  if ('or' in filter) {
    return (value?: string | number) => {
      return filter.or
        .map((filterItem: ConditionFilterJaql) =>
          createFilterMatcherFn({
            ...filterJaql,
            filter: filterItem,
          }),
        )
        .reduce((acc: boolean, filterMatcher: FilterMatcher) => {
          return acc || filterMatcher(value);
        }, false);
    };
  }

  if ('and' in filter) {
    return (value?: string | number) => {
      return filter.and
        .map((filterItem: ConditionFilterJaql) =>
          createFilterMatcherFn({
            ...filterJaql,
            filter: filterItem,
          }),
        )
        .reduce((acc: boolean, filterMatcher: FilterMatcher) => {
          return acc && filterMatcher(value);
        }, true);
    };
  }

  return createFilterMatcherFn(filterJaql);
}

function createMembersFilterMatcher(filterJaql: FilterJaqlInternal): FilterMatcher {
  const { datatype } = filterJaql;
  const filter = filterJaql.filter as SpecificItemsFilterJaql;
  const formatter = datatype === 'datetime' ? defaultDatetimeFormatter : defaultFormatter;

  return (value?: string | number) => {
    const formattedMembers = filter.members.map(formatter);
    const formattedValue = formatter(value);

    return formattedMembers.includes(formattedValue);
  };
}

function createExcludeMembersFilterMatcher(filterJaql: FilterJaqlInternal): FilterMatcher {
  const { datatype } = filterJaql;
  const filter = filterJaql.filter as ConditionFilterJaql;
  const formatter = datatype === 'datetime' ? defaultDatetimeFormatter : defaultFormatter;

  return (value?: string | number) => {
    const formattedMembers = filter.exclude?.members?.map(formatter) || [];
    const formattedValue = formatter(value);

    return !formattedMembers.includes(formattedValue);
  };
}

/**
 * Turns a text-condition operand into the form text conditions compare: its text form
 * (so numbers, `null` and `undefined` are compared as `"12"`, `"null"` and `"undefined"`),
 * upper-cased for a case-insensitive match. The value is used literally, never as a pattern.
 *
 * @param value - The filter value or the cell value.
 * @returns The upper-cased text form of the value.
 */
function toMatchableText(value: unknown): string {
  return String(value).toUpperCase();
}

function createTextFilterMatcher(filterJaql: FilterJaqlInternal): FilterMatcher {
  const filter = filterJaql.filter as ConditionFilterJaql;
  const conditionFilterType = getSelectedConditionOption(filter);

  if (conditionFilterType === ConditionFilterType.STARTS_WITH) {
    const startsWith = toMatchableText(filter.startsWith);
    return (value?: string | number) => {
      return toMatchableText(value).startsWith(startsWith);
    };
  }

  if (conditionFilterType === ConditionFilterType.ENDS_WITH) {
    const endsWith = toMatchableText(filter.endsWith);
    return (value?: string | number) => {
      return toMatchableText(value).endsWith(endsWith);
    };
  }

  // CONTAINS is selected only when `contains` is set
  if (conditionFilterType === ConditionFilterType.CONTAINS && filter.contains !== undefined) {
    const contains = toMatchableText(filter.contains);
    return (value?: string | number) => {
      return toMatchableText(value).includes(contains);
    };
  }

  if (conditionFilterType === ConditionFilterType.EQUALS) {
    return (value?: string | number) => {
      return (
        (value as string).localeCompare(filter.equals as string, undefined, {
          sensitivity: 'base',
        }) === 0
      );
    };
  }

  if (conditionFilterType === ConditionFilterType.DOESNT_START_WITH) {
    const doesntStartWith = toMatchableText(filter.doesntStartWith);
    return (value?: string | number) => {
      return !toMatchableText(value).startsWith(doesntStartWith);
    };
  }

  if (conditionFilterType === ConditionFilterType.DOESNT_END_WITH) {
    const doesntEndWith = toMatchableText(filter.doesntEndWith);
    return (value?: string | number) => {
      return !toMatchableText(value).endsWith(doesntEndWith);
    };
  }

  // DOESNT_CONTAIN is selected only when `doesntContain` is set
  if (
    conditionFilterType === ConditionFilterType.DOESNT_CONTAIN &&
    filter.doesntContain !== undefined
  ) {
    const doesntContain = toMatchableText(filter.doesntContain);
    return (value?: string | number) => {
      return !toMatchableText(value).includes(doesntContain);
    };
  }

  if (conditionFilterType === ConditionFilterType.DOESNT_EQUAL) {
    return (value?: string | number) => {
      return (
        (value as string).localeCompare(filter.doesntEqual as string, undefined, {
          sensitivity: 'base',
        }) !== 0
      );
    };
  }

  return defaultMatcher;
}

function createNumericFilterMatcher(filterJaql: FilterJaqlInternal): FilterMatcher {
  const filter = filterJaql.filter as ConditionFilterJaql;
  const conditionFilterType = getSelectedConditionOption(filter);

  if (conditionFilterType === ConditionFilterType.EQUALS) {
    return (value?: string | number) => {
      return Number(filter.equals) === Number(value);
    };
  }

  if (conditionFilterType === ConditionFilterType.DOESNT_EQUAL) {
    return (value?: string | number) => {
      return Number(filter.doesntEqual) !== Number(value);
    };
  }

  if (conditionFilterType === ConditionFilterType.LESS_THAN) {
    return (value?: string | number) => {
      return Number(value) < Number(filter.toNotEqual);
    };
  }

  if (conditionFilterType === ConditionFilterType.GREATER_THAN) {
    return (value?: string | number) => {
      return Number(value) > Number(filter.fromNotEqual);
    };
  }

  if (conditionFilterType === ConditionFilterType.BETWEEN_NOT_EQUAL) {
    return (value?: string | number) => {
      return (
        Number(value) > Number(filter.fromNotEqual) && Number(value) < Number(filter.toNotEqual)
      );
    };
  }

  if (conditionFilterType === ConditionFilterType.BETWEEN) {
    return (value?: string | number) => {
      return Number(filter.to) >= Number(value) && Number(value) >= Number(filter.from);
    };
  }

  if (conditionFilterType === ConditionFilterType.GREATER_THAN_OR_EQUAL) {
    return (value?: string | number) => {
      return Number(value) >= Number(filter.from);
    };
  }

  if (conditionFilterType === ConditionFilterType.LESS_THAN_OR_EQUAL) {
    return (value?: string | number) => {
      return Number(filter.to) >= Number(value);
    };
  }

  return defaultMatcher;
}

/**
 * Creates a predicate that tells whether a raw data value passes the given filter JAQL.
 *
 * Supports specific-items and excluded-members filters on any data type, and condition filters
 * on text and numeric data. A condition with no matcher of its own, such as "not between" on
 * numeric data, rejects every value, as does any other filter.
 *
 * @param filterJaql - The filter JAQL to match values against; its `filter` part must be set.
 * @returns A predicate that returns `true` when a value passes the filter.
 * @internal
 */
export function createFilterMatcher(filterJaql: FilterJaql): FilterMatcher {
  const filterJaqlInternal = filterJaql as FilterJaqlInternal;
  const { datatype } = filterJaqlInternal;
  const { filter } = filterJaqlInternal;
  if (filter === undefined || filter === null) {
    // without a filter part the condition checks below would fail reading it
    throw new Error('createFilterMatcher: filterJaql.filter is required');
  }

  if (isSpecificItemsFilter(filter)) {
    return createMembersFilterMatcher(filterJaqlInternal);
  }

  if (
    isConditionFilter(filter) &&
    getSelectedConditionOption(filter) === ConditionFilterType.IS_NOT
  ) {
    return createExcludeMembersFilterMatcher(filterJaqlInternal);
  }

  // text filters
  if (datatype === 'text') {
    return createCombinedFilterMatcher(createTextFilterMatcher, filterJaqlInternal);
  }

  // // numeric filters
  if (datatype === 'numeric') {
    return createCombinedFilterMatcher(createNumericFilterMatcher, filterJaqlInternal);
  }

  return defaultMatcher;
}
