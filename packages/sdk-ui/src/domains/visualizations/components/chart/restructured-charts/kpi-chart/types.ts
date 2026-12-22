import type { KpiComparison } from '@/domains/visualizations/core/chart-data-options/types';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types';
import type { NumberFormatConfig } from '@/types';

/**
 * Computed comparison data for a KPI chart, as resolved by the data layer.
 * Mirrors the public {@link KpiComparison} union, with all math and coloring resolved.
 */
export type KpiComparisonData =
  | {
      type: 'previous-period';
      baseline: number;
      deltaValue: number;
      deltaPercent?: number;
      labelKey: string;
    }
  | {
      type: 'delta';
      baseline: number;
      deltaValue: number;
      deltaPercent?: number;
      label: string;
      color?: string;
    }
  | {
      type: 'target';
      target: number;
      percentOfTarget?: number;
      toGo: number;
      label: string;
      color?: string;
    }
  | {
      type: 'value';
      value: number;
      label: string;
      color?: string;
      numberFormatConfig?: NumberFormatConfig;
    };

/**
 * Processed chart data ready for the KPI renderer.
 */
export type KpiChartData = {
  type: 'kpi';
  /** Whether the query returned any rows; false triggers the no-results overlay. */
  hasRows: boolean;
  value?: number;
  valueTitle: string;
  valueColor?: string;
  /**
   * Headline date bucket as epoch milliseconds — shown in the header when the headline is a single
   * bucket: the last one, or the last highlighted one while a highlight is active.
   */
  valuePeriodMs?: number;
  /**
   * Raw value of the category cell the headline was read from (e.g. `'2013-01-01T00:00:00'`),
   * as opposed to {@link KpiChartData.valuePeriodMs | valuePeriodMs}'s parsed epoch. This is the form every other chart's
   * `entries.category` carries, so it's what downstream filter builders (cross-filtering, JTD)
   * can parse. Set only when the headline is a single bucket — so not for a `valueMode: 'total'`
   * aggregate, barring the marker-less fallback below, which reads the last bucket after all.
   */
  categoryValue?: string | number;
  /**
   * Display text of the category cell the headline was read from — the caption's stand-in for
   * {@link KpiChartData.valuePeriodMs | valuePeriodMs} when the category isn't a date, and therefore set only in that case.
   * Follows {@link KpiChartData.categoryValue | categoryValue}'s single-bucket rule otherwise.
   */
  categoryDisplayValue?: string;
  numberFormatConfig?: NumberFormatConfig;
  comparison?: KpiComparisonData;
  /**
   * `null` points are gaps in the sparkline (`getKpiChartData` draws them as `0` when the value's
   * `treatNullDataAsZeros` is set). `x` is the bucket's epoch for a date category and its plain
   * ordinal otherwise, in which case `categoryDisplayValue` carries the bucket's own label — see
   * `getKpiChartData`. `categoryValue` is the bucket's unparsed category cell; a zero-filled bucket
   * carries its date in its neighbors' form instead, or nothing when that form can't be reproduced
   * (see `withMissingDateBucketsAsZeros`). `blur` is set on every point while a highlight is active
   * (`true` for a bucket the highlight leaves out, and for a zero-filled one even when the
   * selection names it, since no row backs it) and on none otherwise.
   */
  sparklinePoints?: {
    x: number;
    y: number | null;
    categoryDisplayValue?: string;
    categoryValue?: string | number;
    blur?: boolean;
  }[];
};

/**
 * Checks whether the given generic chart data is shaped as {@link KpiChartData}.
 *
 * @param chartData - The chart data of any chart type.
 * @returns `true` when its `type` is `kpi`.
 */
export const isKpiChartData = (chartData: ChartData): chartData is KpiChartData =>
  chartData.type === 'kpi';
