import { createCalculatedAttribute } from '../../attributes/attributes.js';
import type { Attribute, Filter, LevelAttribute, MembersFilterConfig } from '../../interfaces.js';
import type { FilterJaql } from '../../types.js';
import { MetadataTypes } from '../../types.js';
import * as filterFactory from '../factory.js';
import { getDefaultBaseFilterConfig, simplifyFilterConfig } from '../filter-config-utils.js';
import {
  createAttributeFromFilterJaql,
  createMeasureFromFilterJaql,
} from './attribute-measure-util.js';
import {
  createAttributeFilterFromConditionFilterJaql,
  createMeasureFilterFromConditionFilterJaql,
} from './condition-filter-util.js';
import { extractFilterTypeFromFilterJaql } from './filter-types-util.js';
import type {
  BaseFilterJaql,
  ConditionFilterJaql,
  FilterJaqlInternal,
  FilterModalType,
  FilterMultiSelectJaql,
  PeriodFilterJaql,
  RangeFilterJaql,
  SpecificItemsFilterJaql,
} from './types.js';
import { FILTER_TYPES } from './types.js';

/**
 * Creates a generic filter (aka pass-through JAQL filter) if the JAQL cannot be translated to a specific filter type.
 *
 * @param jaql - The JAQL object.
 * @param guid - GUID for the filter.
 * @returns A generic Filter object.
 */
export const createGenericFilter = (
  jaql: FilterJaql | FilterJaqlInternal,
  guid: string,
): Filter => {
  const baseFilter = {
    config: { ...getDefaultBaseFilterConfig(), guid, originalFilterJaql: jaql },
    jaql: (nested?: boolean) => {
      if (nested) {
        return jaql;
      }
      return {
        jaql,
        panel: 'scope',
      };
    },
    attribute: {
      id: jaql.dim,
    },
    type: 'filter',
  };

  return {
    ...baseFilter,
  } as Filter;
};

/**
 * Creates a filter that includes all members of the attribute.
 *
 * @param attribute - The attribute.
 * @param guid - GUID for the filter.
 * @returns The created Filter object.
 */
export const createFilterIncludeAll = (attribute: Attribute, guid: string): Filter => {
  // empty members array is interpreted by server as all members are included
  return filterFactory.members(attribute, [], { guid });
};

/**
 * Creates a filter from a specific items filter JAQL object.
 *
 * @param attribute - Attribute.
 * @param specificItemsFilterJaql - Specific Items Filter Jaql.
 * @param guid - GUID for the filter.
 * @param multiSelection - Whether the filter allows selecting several members; defaults to `true`.
 * @returns Filter object.
 */
export const createFilterFromSpecificItemsFilterJaql = (
  attribute: Attribute,
  specificItemsFilterJaql: SpecificItemsFilterJaql,
  guid: string,
  multiSelection?: boolean,
): Filter => {
  const deactivatedMembers = getDeactivatedMembersFromFilterJaql(specificItemsFilterJaql);
  const activeMembers = getActiveMembersFromFilterJaql(specificItemsFilterJaql, deactivatedMembers);
  const config: MembersFilterConfig = simplifyFilterConfig({
    guid,
    excludeMembers: false,
    enableMultiSelection: multiSelection ?? true,
    deactivatedMembers,
  });

  return filterFactory.members(attribute, activeMembers, config);
};

function getDeactivatedMembersFromFilterJaql(filterJaql: SpecificItemsFilterJaql): string[] {
  return filterJaql.filter?.turnedOff ? filterJaql.filter?.exclude?.members ?? [] : [];
}

function getActiveMembersFromFilterJaql(
  filterJaql: SpecificItemsFilterJaql,
  deactivatedMembers: string[] | undefined,
): string[] {
  const allMembers = filterJaql.members;
  return deactivatedMembers
    ? allMembers.filter((member) => !deactivatedMembers.includes(member))
    : allMembers;
}

/**
 * Creates a filter from a date range filter JAQL object.
 *
 * @param attribute - Attribute.
 * @param rangeFilterJaql - Range Filter Jaql.
 * @param guid - GUID for the filter.
 * @returns Filter object.
 */
export const createFilterFromDateRangeFilterJaql = (
  attribute: LevelAttribute,
  rangeFilterJaql: RangeFilterJaql,
  guid: string,
): Filter => {
  // fromNotEqual/toNotEqual are declared as `number` on ConditionFilterJaqlOptions (numeric
  // conditions); dates publish them as ISO strings, so read them loosely here rather than
  // widening the shared numeric type on RangeFilterJaql.
  const { fromNotEqual, toNotEqual } = rangeFilterJaql as {
    fromNotEqual?: string;
    toNotEqual?: string;
  };
  if (typeof toNotEqual === 'string') {
    return filterFactory.dateBefore(attribute, toNotEqual, { guid });
  }
  if (typeof fromNotEqual === 'string') {
    return filterFactory.dateAfter(attribute, fromNotEqual, { guid });
  }
  return filterFactory.dateRange(
    attribute,
    rangeFilterJaql.from as string,
    rangeFilterJaql.to as string,
    { guid },
  );
};

/**
 * Creates a filter from a numeric range filter JAQL object.
 *
 * @param attribute - Attribute.
 * @param rangeFilterJaql - Range Filter Jaql.
 * @param guid - GUID for the filter.
 * @returns Filter object.
 */
export const createFilterFromNumericRangeJaql = (
  attribute: Attribute,
  rangeFilterJaql: RangeFilterJaql,
  guid: string,
): Filter => {
  return filterFactory.between(
    attribute,
    rangeFilterJaql.from as number,
    rangeFilterJaql.to as number,
    { guid },
  );
};

/**
 * Creates a filter from a period filter JAQL object.
 *
 * @param attribute - Attribute.
 * @param periodFilterJaql - Period Filter Jaql.
 * @param guid - GUID for the filter.
 * @returns Filter object.
 */
export const createFilterFromPeriodFilterJaql = (
  attribute: LevelAttribute,
  periodFilterJaql: PeriodFilterJaql,
  guid: string,
): Filter => {
  if (periodFilterJaql.last) {
    return filterFactory.dateRelativeTo(
      attribute,
      periodFilterJaql.last.offset,
      periodFilterJaql.last.count,
      periodFilterJaql.last.anchor,
      { guid },
    );
  } else {
    return filterFactory.dateRelativeFrom(
      attribute,
      periodFilterJaql.next.offset,
      periodFilterJaql.next.count,
      periodFilterJaql.next.anchor,
      { guid },
    );
  }
};

/**
 * Creates a filter from a custom filter JAQL object.
 *
 * @param attribute - Attribute.
 * @param customFilterJaql - Custom Filter Jaql.
 * @param guid - GUID for the filter.
 * @returns Filter object.
 */
export const createFilterFromCustomFilterJaql = (
  attribute: Attribute,
  customFilterJaql: BaseFilterJaql,
  guid: string,
): Filter => {
  return filterFactory.customFilter(attribute, customFilterJaql, {
    guid,
  });
};

/**
 * Checks that a value is a members list holding only the NULL member.
 *
 * @param members - Value of a JAQL `members` key.
 * @returns `true` for `[null]`.
 */
const isNullMemberOnly = (members: unknown): boolean =>
  Array.isArray(members) && members.length === 1 && members[0] === null;

/**
 * Rebuilds `filterFactory.isEmpty` / `isNotEmpty` on a numeric attribute from the JAQL its
 * `EmptyFilter` emits, `{ members: [null] }` or `{ exclude: { members: [null] } }`, which
 * `MembersFilter` cannot hold because it rejects a `null` member. A nested `filter` (turned-off
 * members or a background filter) is not part of those forms, so such JAQL is left alone.
 *
 * @param attribute - Attribute the filter JAQL belongs to.
 * @param filterJaql - The `filter` part of the JAQL.
 * @param guid - GUID for the filter.
 * @returns The empty filter, or `undefined` when the JAQL is not one of those forms.
 */
const createNumericEmptyFilter = (
  attribute: Attribute,
  filterJaql: FilterJaqlInternal['filter'],
  guid: string,
): Filter | undefined => {
  if (attribute.type !== MetadataTypes.NumericAttribute || !filterJaql) return undefined;
  const { members, exclude, filter } = filterJaql as {
    members?: unknown;
    exclude?: { members?: unknown };
    filter?: unknown;
  };
  if (filter !== undefined) return undefined;
  if (isNullMemberOnly(members)) return filterFactory.isEmpty(attribute, { guid });
  if (isNullMemberOnly(exclude?.members)) return filterFactory.isNotEmpty(attribute, { guid });
  return undefined;
};

/**
 * Creates a filter from a filter JAQL object.
 *
 * @param jaql - The filter JAQL object.
 * @param guid - GUID for the filter.
 * @returns Filter object.
 */
export const createFilterFromJaqlInternal = (jaql: FilterJaqlInternal, guid: string): Filter => {
  try {
    // A calculated dimension (CD) filter is identified by its formula + context
    // rather than a `dim`. It is deserialized into a first-class filter backed by a
    // calculated attribute and routed through the same filter-type handling below.
    const isCalculatedDimension = MetadataTypes.isCalculatedAttribute(jaql);

    const filterJaqlWrapperWithType = extractFilterTypeFromFilterJaql(
      jaql,
      jaql.datatype as FilterModalType,
    );

    const { filter: filterJaqlWithType } = filterJaqlWrapperWithType;
    const { filterType } = filterJaqlWithType;
    const attribute = isCalculatedDimension
      ? createCalculatedAttribute(jaql)
      : createAttributeFromFilterJaql(jaql);
    // A CD filter always filters on its attribute, never on a measure, so skip
    // measure detection to route conditions through the attribute filter path.
    const measure = isCalculatedDimension ? undefined : createMeasureFromFilterJaql(jaql);

    const numericEmptyFilter = measure
      ? undefined
      : createNumericEmptyFilter(attribute, jaql.filter, guid);
    if (numericEmptyFilter) return numericEmptyFilter;

    switch (filterType) {
      case FILTER_TYPES.INCLUDE_ALL:
        return createFilterIncludeAll(attribute, guid);
      case FILTER_TYPES.SPECIFIC_ITEMS:
        return createFilterFromSpecificItemsFilterJaql(
          attribute,
          filterJaqlWithType as SpecificItemsFilterJaql,
          guid,
          (filterJaqlWithType as FilterMultiSelectJaql).multiSelection,
        );
      case FILTER_TYPES.CONDITION:
        if (measure) {
          return createMeasureFilterFromConditionFilterJaql(
            measure,
            filterJaqlWithType as ConditionFilterJaql,
            guid,
          );
        } else {
          return createAttributeFilterFromConditionFilterJaql(
            attribute,
            filterJaqlWithType as ConditionFilterJaql,
            guid,
          );
        }
      case FILTER_TYPES.DATE_RANGE:
        return createFilterFromDateRangeFilterJaql(
          attribute as LevelAttribute,
          filterJaqlWithType,
          guid,
        );
      case FILTER_TYPES.PERIOD:
        return createFilterFromPeriodFilterJaql(
          attribute as LevelAttribute,
          filterJaqlWithType as PeriodFilterJaql,
          guid,
        );
      case FILTER_TYPES.NUMERIC_RANGE:
        return createFilterFromNumericRangeJaql(attribute, filterJaqlWithType, guid);
      case FILTER_TYPES.ADVANCED:
        return createFilterFromCustomFilterJaql(attribute, filterJaqlWithType, guid);
      case FILTER_TYPES.INVALID:
        return createGenericFilter(jaql, guid);
    }
  } catch (e) {
    // if a filter type is untranslatable, fall back to the generic pass-through JAQL filter
    console.debug(
      'Fall back to generic pass-through JAQL filter due to filter translation error:',
      e,
    );
  }
  return createGenericFilter(jaql, guid);
};
