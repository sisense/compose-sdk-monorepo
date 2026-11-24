import type { PivotGrandTotals } from '@sisense/sdk-data';

import type {
  DimensionItemJSON,
  KpiComparisonJSON,
  MeasureItemJSON,
} from '@/modules/analytics-composer/nlq-v3-translator/types';

/**
 * The parts of the translator's chart JSON that a composed data options schema needs as schemas of
 * their own: a dimension item, a measure item, and the two values that are neither.
 *
 * Type-only: the schema generator (`scripts/generate-widget-schemas`) reads this map and emits
 * `item-schemas.generated.ts` from it, so the shipped schemas cannot drift from the types the
 * translator accepts.
 */
export interface WidgetSchemaItems {
  /** One item of a dimension slot. */
  dimensionItem: DimensionItemJSON;
  /** One item of a measure slot. */
  measureItem: MeasureItemJSON;
  /** The KPI `comparison` data option, which the KPI's own data options mapping builds. */
  kpiComparison: KpiComparisonJSON;
  /** The pivot `grandTotals` data option, which the translator passes through. */
  pivotGrandTotals: PivotGrandTotals;
}
