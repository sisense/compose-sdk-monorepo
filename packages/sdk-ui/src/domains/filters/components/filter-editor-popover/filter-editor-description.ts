import type { Filter } from '@sisense/sdk-data';
import { isDateRangeFilter, isNumericFilter } from '@sisense/sdk-data';

import {
  getFilterAttributeValueType,
  isIncludeAllFilter,
  isIncludeMembersFilter,
  isNumericBetweenFilter,
  isRelativeDateFilterWithoutAnchor,
  isSupportedByFilterEditor,
} from './utils.js';

/**
 * What the filter editor footer says about the filter being edited.
 *
 * - `selected` — a list of chosen members, read back as a count.
 * - `range` — a numeric From / To range.
 * - `condition` — any other condition; on a date field it is introduced as what the filter shows.
 */
export type FilterEditorDescription =
  | { readonly kind: 'selected'; readonly count: number }
  | { readonly kind: 'range'; readonly from: number; readonly to: number }
  | { readonly kind: 'condition'; readonly isDatetime: boolean };

/**
 * Works out the footer description of the filter being edited.
 *
 * Nothing is described when there is nothing to apply, when every value is included, or for a
 * filter the editor does not support. Date members, relative periods and date ranges are not
 * described yet: they read back as a resolved date range, which is not computed here.
 *
 * @param filter - The filter as currently edited, or `null` while the editor holds no valid filter.
 * @returns The description, or `null` when the footer shows none.
 */
export function getFilterEditorDescription(filter: Filter | null): FilterEditorDescription | null {
  if (!filter || !isSupportedByFilterEditor(filter) || isIncludeAllFilter(filter)) {
    return null;
  }

  const isDatetime = getFilterAttributeValueType(filter.attribute) === 'datetime';

  if (isDatetime) {
    const isResolvedToDateRange =
      isIncludeMembersFilter(filter) ||
      isRelativeDateFilterWithoutAnchor(filter) ||
      isDateRangeFilter(filter);
    return isResolvedToDateRange ? null : { kind: 'condition', isDatetime };
  }

  if (isIncludeMembersFilter(filter)) {
    return filter.members.length > 0 ? { kind: 'selected', count: filter.members.length } : null;
  }

  if (
    isNumericBetweenFilter(filter) &&
    isNumericFilter(filter) &&
    filter.valueA !== undefined &&
    filter.valueB !== undefined
  ) {
    return { kind: 'range', from: filter.valueA, to: filter.valueB };
  }

  return { kind: 'condition', isDatetime };
}

/**
 * Formats a range bound for the given language without losing precision: as many significant
 * digits as the shortest form that reads back as the same number, so `1e-21` does not round to `0`.
 *
 * @param value - The bound.
 * @param locale - The language to format for; the runtime default when missing.
 * @returns The bound with the language's separators, e.g. `1,234.5` in English.
 */
export function formatRangeBound(value: number, locale: string | undefined): string {
  const [mantissa] = Math.abs(value).toExponential().split('e');
  const significantDigits = Math.min(21, mantissa.replace('.', '').length);
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: significantDigits }).format(
    value,
  );
}
