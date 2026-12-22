import type {
  CartesianChartDataOptions,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types';
import { isCartesian } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import type { ChartProps, RegularChartProps } from '@/props';

/**
 * Checks whether chart props are those of a regular (non-tabular) chart: every chart type but
 * `table`, whose props carry table columns instead of chart data options.
 *
 * Module-private: it exists for {@link isAdvancedChart}, which narrows to the same type and
 * therefore has to ask it first. Nothing else branches on the tabular chart type any more.
 *
 * @param props - The chart props.
 * @returns `true` when the props are those of a regular chart.
 */
const isRegularChartProps = (props: ChartProps): props is RegularChartProps => {
  return props.chartType !== 'table';
};

/**
 * Checks whether a chart renders through the advanced path: the one that queries trend and
 * forecast measures and retries without the ones the backend rejects.
 *
 * The question is answered by the data options, not by the chart type alone: a cartesian chart is
 * advanced only while one of its measures carries `forecast` or `trend`. The shared chart body is
 * the only renderer that asks it, and every chart renders through that body: a widget's, and a
 * public `Chart`'s, which resolves the same body in the registry.
 *
 * @param props - The chart props.
 * @returns `true` when the chart must render through `AdvancedChart`.
 */
export const isAdvancedChart = (props: ChartProps): props is RegularChartProps => {
  if (!isRegularChartProps(props) || !isCartesian(props.chartType)) return false;
  const cartesianDataOptions = props.dataOptions as CartesianChartDataOptions;
  // check if any advanced funtions exit
  return cartesianDataOptions.value.some(
    (v) =>
      (v as StyledMeasureColumn)?.forecast !== undefined ||
      (v as StyledMeasureColumn)?.trend !== undefined,
  );
};
