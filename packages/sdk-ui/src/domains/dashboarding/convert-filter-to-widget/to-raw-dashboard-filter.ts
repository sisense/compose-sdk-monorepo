import { type Filter, isMembersFilter } from '@sisense/sdk-data';
import omit from 'lodash-es/omit';

import { filterToFilterDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils';
import { type FilterDto, isCascadingFilterDto } from '@/infra/api/types/dashboard-dto';

import { asRecord, type FilterClause } from './filter-clause';

const withClause = (dto: FilterDto, clause: FilterClause): FilterDto => ({
  ...dto,
  jaql: { ...dto.jaql, filter: clause },
});

// A members filter with a background filter is translated in its query form, an `and` of the
// selection and the background, next to the nested background clause the stored form carries. The
// planner reads the stored form, so the `and` is folded back into the selection.
const withBackgroundAsStored = (filter: Filter, dto: FilterDto): FilterDto => {
  if (!isMembersFilter(filter) || !filter.config.backgroundFilter) return dto;

  const clause = asRecord(dto.jaql.filter);
  const [selection] = Array.isArray(clause?.and) ? (clause.and as unknown[]) : [];
  if (!clause || !asRecord(selection)) return dto;

  return withClause(dto, { ...asRecord(selection), ...omit(clause, 'and') });
};

// Translation drops the flag that tells a numeric Between condition from a numeric range: both are
// a `from` and a `to`. The filter's original JAQL is the only place it survives, and it counts only
// while the bounds are still the original ones.
const withBetweenFlag = (filter: Filter, dto: FilterDto): FilterDto => {
  const clause = asRecord(dto.jaql.filter);
  const original = asRecord(asRecord(filter.config.originalFilterJaql)?.filter);
  if (!clause || !original || clause.isBetween !== undefined) return dto;

  const isOriginalBetween =
    original.isBetween === true &&
    clause.from !== undefined &&
    clause.to !== undefined &&
    clause.from === original.from &&
    clause.to === original.to;

  return isOriginalBetween ? withClause(dto, { ...clause, isBetween: true }) : dto;
};

/**
 * Rebuilds the stored form of a dashboard filter, which is what `planFilterConversion` reads.
 *
 * It goes through the translation every filter write goes through, so the planner sees what the
 * host would save for the filter now: an include-all selection, a background clause and
 * deactivated members come out as stored. Two facts the translation does not keep are put back: the
 * primary flag and the Between flag of a numeric condition. The filter's original JAQL is the only
 * place they survive.
 *
 * @param filter - A dashboard filter.
 * @returns The stored form, or `null` for a cascading filter, which cannot be converted.
 */
export const toRawDashboardFilter = (filter: Filter): FilterDto | null => {
  const translated = filterToFilterDto(filter);
  if (isCascadingFilterDto(translated)) return null;

  const raw = withBetweenFlag(filter, withBackgroundAsStored(filter, translated));
  const isPrimary = asRecord(filter.config.originalFilterJaql)?.isPrimary === true;

  return isPrimary ? { ...raw, jaql: { ...raw.jaql, isPrimary } } : raw;
};
