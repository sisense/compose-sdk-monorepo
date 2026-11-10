import type { Filter } from '@sisense/sdk-data';

import { filterToFilterDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils';
import { type FilterDto, isCascadingFilterDto } from '@/infra/api/types/dashboard-dto';

import { asRecord } from './filter-clause';

/**
 * Rebuilds the stored form of a dashboard filter, which is what `planFilterConversion` reads.
 *
 * It goes through the translation every filter write goes through, so the planner sees what the
 * host would save for the filter now: an include-all selection, a background clause and
 * deactivated members come out as stored. The primary flag is the one fact that translation drops,
 * and the filter's original JAQL is the only place it survives.
 *
 * @param filter - A dashboard filter.
 * @returns The stored form, or `null` for a cascading filter, which cannot be converted.
 */
export const toRawDashboardFilter = (filter: Filter): FilterDto | null => {
  const raw = filterToFilterDto(filter);
  if (isCascadingFilterDto(raw)) return null;

  const isPrimary = asRecord(filter.config.originalFilterJaql)?.isPrimary === true;

  return isPrimary ? { ...raw, jaql: { ...raw.jaql, isPrimary } } : raw;
};
