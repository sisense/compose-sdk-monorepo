import type { KpiComparison } from '@/types';

import type { WidgetSubtype } from './types';

/**
 * The comparison type each kpi widget subtype stands for: the one table between how a widget
 * saves the kpi comparison mode (its `subtype`) and the SDK's `comparison.type`. `kpi/standard`
 * has no comparison, so it is not listed.
 */
const KPI_SUBTYPE_COMPARISON_TYPES = {
  'kpi/goal': 'target',
  'kpi/trend': 'delta',
  'kpi/value': 'value',
  'kpi/previous-period': 'previous-period',
} as const satisfies Partial<Record<WidgetSubtype, KpiComparison['type']>>;

type KpiComparisonSubtype = keyof typeof KPI_SUBTYPE_COMPARISON_TYPES;

const KPI_COMPARISON_SUBTYPES: readonly string[] = Object.keys(KPI_SUBTYPE_COMPARISON_TYPES);

const isKpiComparisonSubtype = (subtype: unknown): subtype is KpiComparisonSubtype =>
  typeof subtype === 'string' && KPI_COMPARISON_SUBTYPES.includes(subtype);

/**
 * The comparison type of a kpi widget subtype.
 *
 * @param subtype - The widget subtype.
 * @returns The comparison type, or `undefined` for `kpi/standard`, no subtype or an unknown one.
 */
export const kpiComparisonTypeOfSubtype = (subtype: unknown): KpiComparison['type'] | undefined =>
  isKpiComparisonSubtype(subtype) ? KPI_SUBTYPE_COMPARISON_TYPES[subtype] : undefined;

/**
 * The kpi widget subtype that saves a comparison type.
 *
 * @param type - The comparison type, if any.
 * @returns The subtype, or `kpi/standard` when there is no comparison.
 */
export const kpiSubtypeOfComparisonType = (
  type: KpiComparison['type'] | undefined,
): KpiComparisonSubtype | 'kpi/standard' =>
  KPI_COMPARISON_SUBTYPES.filter(isKpiComparisonSubtype).find(
    (subtype) => KPI_SUBTYPE_COMPARISON_TYPES[subtype] === type,
  ) ?? 'kpi/standard';
