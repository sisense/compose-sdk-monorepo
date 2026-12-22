import type { TFunction } from '@sisense/sdk-common';
import type { Filter } from '@sisense/sdk-data';

import { isNumericString } from '@/shared/utils/is-numeric-string.js';

import {
  filterToDefaultValues,
  filterToOption,
} from '../../../criteria-filter-tile/criteria-filter-operations.js';
import {
  isConditionalFilter,
  isExcludeMembersFilter,
  isNumericBetweenFilter,
  isSupportedByFilterEditor,
} from '../../utils.js';
import {
  createRankingFilter,
  DEFAULT_RANKING_COUNT,
  isRankingCondition,
} from '../ranking-condition/ranking-condition-utils.js';
import {
  createExcludeMembersFilter,
  getConfigWithUpdatedDeactivated,
  getCriteriaFilterBuilder,
  getMembersWithoutDeactivated,
} from '../utils.js';
import type { NumericConditionFilterData, NumericConditionType } from './types.js';
import { NumericCondition } from './types.js';

/**
 * Validates the value typed into the numeric condition input.
 *
 * @param value - The typed value.
 * @param t - The translation function.
 * @returns The translated "invalid number" error, or `undefined` for a numeric string.
 */
export function validateInputValue(value: string, t: TFunction) {
  if (!isNumericString(value)) {
    return t('filterEditor.validationErrors.invalidNumber');
  }

  return undefined;
}

/**
 * Picks the numeric condition that describes a filter.
 *
 * @param filter - The edited filter.
 * @param initialCondition - The condition to return when the filter is not a supported
 *   conditional filter, or is a numeric between filter.
 * @returns The exclude condition for an exclude members filter, the filter's own condition for
 *   any other conditional filter, or `initialCondition`.
 */
export function getNumericFilterCondition(
  filter: Filter,
  initialCondition: NumericConditionType,
): NumericConditionType {
  if (
    !isConditionalFilter(filter) ||
    isNumericBetweenFilter(filter) ||
    !isSupportedByFilterEditor(filter)
  ) {
    // returns first condition by default
    return initialCondition;
  }

  if (isExcludeMembersFilter(filter)) {
    return NumericCondition.EXCLUDE;
  }

  return filterToOption(filter) as NumericConditionType;
}

/**
 * Reads the value a numeric conditional filter compares against.
 *
 * @param filter - The edited filter.
 * @returns The first value of the conditional filter as a string, or an empty string for any
 *   other filter.
 */
export function getNumericFilterValue(filter: Filter): string {
  if (!isConditionalFilter(filter)) {
    return '';
  }
  const value = filterToDefaultValues(filter)[0] ?? '';
  return `${value}`;
}

/**
 * Builds the filter the numeric condition section describes.
 *
 * @param baseFilter - The edited filter, which supplies the attribute and config.
 * @param data - The selected condition, the typed value, the selected members, whether
 *   multi-selection is enabled, and the ranking count and measure.
 * @returns An exclude members filter, a ranking filter or a numeric condition filter, or `null`
 *   when the condition is incomplete: no member, no ranking measure, or a non-numeric value.
 */
export function createConditionalFilter(baseFilter: Filter, data: NumericConditionFilterData) {
  const { attribute } = baseFilter;
  const { condition, value, selectedMembers, multiSelectEnabled, rankingCount, rankingMeasure } =
    data;
  if (condition === NumericCondition.EXCLUDE) {
    const config = getConfigWithUpdatedDeactivated(baseFilter, selectedMembers);
    const members = getMembersWithoutDeactivated(baseFilter, selectedMembers);

    return createExcludeMembersFilter(attribute, members, {
      ...config,
      enableMultiSelection: multiSelectEnabled,
    });
  }

  if (isRankingCondition(condition)) {
    const count = rankingCount ?? DEFAULT_RANKING_COUNT;
    return createRankingFilter(baseFilter, condition, count, rankingMeasure ?? null);
  }

  if (!isNumericString(value)) {
    return null;
  }

  const builder = getCriteriaFilterBuilder(condition);
  return builder.fn(attribute, parseFloat(value), baseFilter.config);
}
