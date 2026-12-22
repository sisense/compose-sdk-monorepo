import type {
  DateLevel,
  DimensionalLevelAttribute,
  RelativeDateFilter as RelativeDateFilterType,
} from '@sisense/sdk-data';
import { DateLevels, DateOperators } from '@sisense/sdk-data';
import type { ManipulateType } from 'dayjs';
import dayjs from 'dayjs';
import quarterOfYear from 'dayjs/plugin/quarterOfYear';

import { TranslatableError } from '@/infra/translation/translatable-error';

dayjs.extend(quarterOfYear);

/**
 * Creates the anchor date of a relative date filter: its `anchor` (today when unset), shifted by
 * its `offset` in its level's units, back for a "last" filter and forward for a "next" filter.
 *
 * @param filter - Relative date filter on a year, quarter, month, week or day level.
 * @returns The anchor date.
 * @throws A `TranslatableError` when the filter attribute has any other level.
 */
export function createAnchorDateFromRelativeDateFilter(
  filter: RelativeDateFilterType,
): dayjs.Dayjs {
  const { offset, operator, attribute, anchor } = filter;
  const date = dayjs(anchor);
  const granularity = (attribute as DimensionalLevelAttribute).granularity as DateLevel;
  const supportedGranularityToOffset = new Set([
    DateLevels.Years,
    DateLevels.Quarters,
    DateLevels.Months,
    DateLevels.Weeks,
    DateLevels.Days,
  ]) as Set<DateLevel>;

  if (!supportedGranularityToOffset.has(granularity)) {
    throw new TranslatableError('errors.filter.unsupportedDatetimeLevel');
  }

  if (!offset) return date;

  return date[operator === DateOperators.Last ? 'subtract' : 'add'](
    offset,
    granularity.toLowerCase() as ManipulateType,
  );
}
