import type { Filter } from '@sisense/sdk-data';
import { createFilterFromJaql } from '@sisense/sdk-data';

import { isEditableDateConditionFilter } from '@/domains/widgets/components/filter-widget/components/condition-date.js';
import { isEditableNumericConditionFilter } from '@/domains/widgets/components/filter-widget/components/condition-numeric.js';
import { isEditableTextConditionFilter } from '@/domains/widgets/components/filter-widget/components/condition-text.js';
import { isEditableNumberRangeFilter } from '@/domains/widgets/components/filter-widget/components/number-range.js';
import { isEditableRangeFilter } from '@/domains/widgets/components/filter-widget/components/range-date.js';
import {
  type CascadingFilterDto,
  type FilterDto,
  isCascadingFilterDto,
} from '@/infra/api/types/dashboard-dto';

import { asRecord, type FilterClause, splitClause } from './filter-clause';
import type { ConversionReasonCode, DashboardFilterJaql, FilterClassification } from './types';

const isDateJaql = (jaql: DashboardFilterJaql): boolean => jaql.datatype === 'datetime';

// Exclusive date bounds are stored with the advanced markers, yet the date Condition reads
// them, so they must not be mistaken for a custom filter.
const isExclusiveDateBound = (jaql: DashboardFilterJaql, clause: FilterClause): boolean =>
  isDateJaql(jaql) &&
  (typeof clause.fromNotEqual === 'string' || typeof clause.toNotEqual === 'string');

const isCustomClause = (jaql: DashboardFilterJaql, clause: FilterClause): boolean =>
  !isExclusiveDateBound(jaql, clause) && ('isAdvanced' in clause || clause.custom === true);

const isIncludeAllClause = (clause: FilterClause): boolean => clause.all === true;

const isMembersClause = (clause: FilterClause): boolean =>
  Array.isArray(clause.members) || Array.isArray(asRecord(clause.exclude)?.members);

const isWithinClause = (clause: FilterClause): boolean =>
  asRecord(clause.last)?.anchor !== undefined || asRecord(clause.next)?.anchor !== undefined;

const isRankingClause = (clause: FilterClause): boolean =>
  typeof clause.top === 'number' || typeof clause.bottom === 'number';

const isDateRangeClause = (jaql: DashboardFilterJaql, clause: FilterClause): boolean =>
  isDateJaql(jaql) && typeof clause.from === 'string' && typeof clause.to === 'string';

// A numeric `from` and `to` without `isBetween` is the slider's range, not a Between condition.
const isNumericRangeClause = (jaql: DashboardFilterJaql, clause: FilterClause): boolean =>
  jaql.datatype === 'numeric' &&
  clause.from !== undefined &&
  clause.to !== undefined &&
  clause.isBetween !== true;

// Translates the raw JAQL so the filter widget's own predicates can judge it.
// A clause the translation cannot build is one the widget cannot hold either.
const translate = (jaql: DashboardFilterJaql): Filter | undefined => {
  try {
    return createFilterFromJaql(jaql);
  } catch {
    return undefined;
  }
};

const isReadableByCondition = (filter: Filter | undefined): boolean =>
  isEditableTextConditionFilter(filter) ||
  isEditableNumericConditionFilter(filter) ||
  isEditableDateConditionFilter(filter);

type Outcome = Omit<FilterClassification, 'reasons'> & {
  reason?: Exclude<ConversionReasonCode, 'locked' | 'primary'>;
};

const LIST: Outcome = { widgetType: 'members', resetsToIncludeAll: false };
const CONDITION: Outcome = { widgetType: 'condition', resetsToIncludeAll: false };
const RANGE: Outcome = { widgetType: 'range', resetsToIncludeAll: false };
const RANK: Outcome = { widgetType: 'rank', resetsToIncludeAll: false };
const EMPTY_CONDITION_FOR_IS_WITHIN: Outcome = {
  widgetType: 'condition',
  resetsToIncludeAll: true,
  reason: 'isWithin',
};
const EMPTY_LIST_FOR_CUSTOM: Outcome = {
  widgetType: 'members',
  resetsToIncludeAll: true,
  reason: 'custom',
};
const EMPTY_LIST_FOR_UNSUPPORTED: Outcome = {
  widgetType: 'members',
  resetsToIncludeAll: true,
  reason: 'unsupported',
};

const classifyJaql = (jaql: DashboardFilterJaql): Outcome => {
  const clause = splitClause(jaql).foreground;

  if (isCustomClause(jaql, clause)) return EMPTY_LIST_FOR_CUSTOM;
  if (isIncludeAllClause(clause) || isMembersClause(clause)) return LIST;
  if (isWithinClause(clause)) return EMPTY_CONDITION_FOR_IS_WITHIN;
  // Ranking is judged on the raw clause: translating a Top / Bottom without a measure logs a warning.
  if (isRankingClause(clause)) {
    return asRecord(clause.by) ? RANK : EMPTY_LIST_FOR_UNSUPPORTED;
  }

  const filter = translate(jaql);
  if (isDateRangeClause(jaql, clause)) {
    return isEditableRangeFilter(filter) ? RANGE : EMPTY_LIST_FOR_UNSUPPORTED;
  }
  if (isNumericRangeClause(jaql, clause)) {
    return isEditableNumberRangeFilter(filter) ? RANGE : EMPTY_LIST_FOR_UNSUPPORTED;
  }
  return isReadableByCondition(filter) ? CONDITION : EMPTY_LIST_FOR_UNSUPPORTED;
};

/**
 * Classifies a dashboard filter for conversion to a filter widget, reading its raw JAQL.
 *
 * @param item - The dashboard filter in the plain-JSON shape the dashboard stores.
 * @returns The reasons the conversion changes the filter and the widget it becomes, or `null` when
 * the filter cannot be converted: a cascading filter, or one with no dimension to attach a widget to.
 */
export function classifyFilter(item: FilterDto | CascadingFilterDto): FilterClassification | null {
  if (isCascadingFilterDto(item) || !item.jaql.dim) return null;

  const { reason, ...widget } = classifyJaql(item.jaql);
  const reasons: ConversionReasonCode[] = [
    ...(item.locked ? (['locked'] as const) : []),
    ...(item.jaql.isPrimary ? (['primary'] as const) : []),
    ...(reason ? [reason] : []),
  ];

  return { reasons, ...widget };
}
