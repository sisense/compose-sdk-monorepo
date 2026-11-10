import { TableComponent } from '@/domains/visualizations/components/table/table-component';
import { isCartesian } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import { widgetMetadataOfAnyKey } from '@/domains/widgets/widget-identity';
import { loadingSkeletonOf } from '@/domains/widgets/widget-metadata/loading-skeleton';
import { TranslatableError } from '@/infra/translation/translatable-error';

import type { CartesianChartDataOptions, StyledMeasureColumn } from '../../../..';
import { asSisenseComponent } from '../../../../infra/decorators/component-decorators/as-sisense-component';
import type { ChartProps, RegularChartProps, TabularChartProps } from '../../../../props';
import './chart.css';
import { AdvancedChart } from './components/advanced-chart';
import { RegularChart } from './components/regular-chart';
import { shouldSkipSisenseContextWaiting } from './helpers/should-skip-sisense-context-waiting';

/**
 * A React component used for easily switching chart types or rendering multiple series of different chart types.
 *
 * @example
 * A chart component displaying total revenue per quarter from the Sample ECommerce data model. The component is currently set to show the data in a column chart.
 *
 * ```tsx
 * import { Chart } from '@sisense/sdk-ui';
 * import { measureFactory } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * const CodeExample = () => (
 *   <Chart
 *     chartType="column" // Change this to "line" to see a line chart
 *     dataSet={DM.DataSource}
 *     dataOptions={{
 *       category: [DM.Commerce.Date.Quarters],
 *       value: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
 *       breakBy: [],
 *     }}
 *   />
 * );
 *
 * export default CodeExample;
 * ```
 *
 * <img src="media://chart-example-1.png" width="700px" />
 *
 * @param props - Chart properties.
 * @returns Chart component representing a chart type as specified in `ChartProps.`{@link ChartProps.chartType | chartType}.
 * @shortDescription Common component for rendering charts of different types including table
 * @group Charts
 * @public
 */
export const Chart = asSisenseComponent({
  componentName: 'Chart',
  loadingSkeleton: ({ chartType }: ChartProps) =>
    loadingSkeletonOf(widgetMetadataOfAnyKey(chartType)),
  shouldSkipSisenseContextWaiting,
  customContextErrorMessageKey: 'errors.chartNoSisenseContext',
})((props: ChartProps) => {
  if (isTabularChartProps(props)) {
    return <TableComponent {...props} />;
  }
  if (isAdvancedChart(props)) {
    return <AdvancedChart {...props} />;
  }
  if (isRegularChartProps(props)) {
    return <RegularChart {...props} />;
  }
  throw new TranslatableError('errors.chartInvalidProps', {
    chartType: props.chartType ?? 'unknown',
  });
});

function isTabularChartProps(props: ChartProps): props is TabularChartProps {
  return props.chartType === 'table' && 'columns' in props.dataOptions;
}

function isRegularChartProps(props: ChartProps): props is RegularChartProps {
  return props.chartType !== 'table';
}

function isAdvancedChart(props: ChartProps): props is RegularChartProps {
  if (!isRegularChartProps(props) || !isCartesian(props.chartType)) return false;
  const cartesianDataOptions = props.dataOptions as CartesianChartDataOptions;
  // check if any advanced funtions exit
  return cartesianDataOptions.value.some(
    (v) =>
      (v as StyledMeasureColumn)?.forecast !== undefined ||
      (v as StyledMeasureColumn)?.trend !== undefined,
  );
}
