import type { Filter } from '@sisense/sdk-data';
import { createFilterFromJaql } from '@sisense/sdk-data';

import { isReadableAdoption } from '@/domains/widgets/components/filter-widget/readable-filter.js';
import type { FilterWidgetFilterType } from '@/domains/widgets/components/filter-widget/types';
import {
  type CascadingFilterDto,
  type FilterDto,
  isCascadingFilterDto,
} from '@/infra/api/types/dashboard-dto';

import { classifyFilter } from './classify-filter';
import { asRecord, splitClause } from './filter-clause';
import type { ConversionReasonCode, FollowedFilterType } from './types';

// What the widget cannot hold. Following never rewrites a filter, so a clause that only a reset to
// include-all would make fit leaves the widget's type alone. `locked` and `primary` are about
// rewriting the filter too, which following never does, so they do not stop it.
const BLOCKING_REASONS: readonly ConversionReasonCode[] = ['isWithin', 'custom', 'unsupported'];

// A clause the translation cannot build is one no widget type can show.
const translate = (item: FilterDto): Filter | undefined => {
  try {
    return createFilterFromJaql(item.jaql);
  } catch {
    return undefined;
  }
};

/**
 * The filter type a filter widget dimension takes when its linked filter was changed by something
 * other than the widget — a selection in a chart, a restored default filter — so that it can show
 * the filter.
 *
 * The type changes only when the current one cannot show the filter, and then becomes the type
 * the conversion of a dashboard filter into a filter widget gives (`planFilterConversion`): List
 * for a members filter, Condition, Range or Rank (with its ranking measure). An include-all filter
 * carries no type, and a filter no type can show without rewriting it leaves the type alone.
 *
 * @param currentType - The dimension's filter type now; none is a List.
 * @param item - The linked filter in the plain-JSON shape the dashboard stores.
 * @returns The type to take, or `null` to keep the current one.
 * @sisenseInternal
 */
export function resolveFollowedFilterType(
  currentType: FilterWidgetFilterType | undefined,
  item: FilterDto | CascadingFilterDto,
): FollowedFilterType | null {
  const classification = classifyFilter(item);
  if (!classification || isCascadingFilterDto(item)) return null;

  const { foreground } = splitClause(item.jaql);
  if (foreground.all === true) return null;

  const filter = translate(item);
  if (filter && isReadableAdoption(filter, currentType)) return null;
  if (classification.reasons.some((reason) => BLOCKING_REASONS.includes(reason))) return null;

  const { widgetType } = classification;
  if (widgetType === (currentType ?? 'members')) return null;

  const rankBy = widgetType === 'rank' ? asRecord(foreground.by) : undefined;
  return { filterType: widgetType, ...(rankBy ? { rankBy } : {}) };
}
