import { createElement } from 'react';

import { useBuiltInWidgetDefinition, widgetBodyAs } from '@/domains/widgets/widget-definitions';
import { isBuiltInChartKey, widgetMetadataOfAnyKey } from '@/domains/widgets/widget-identity';
import { loadingSkeletonOf } from '@/domains/widgets/widget-metadata/loading-skeleton';
import { DefaultWidgetRegistryMount } from '@/infra/plugins/default-registry-mount';
import { TranslatableError } from '@/infra/translation/translatable-error';

import { asSisenseComponent } from '../../../../infra/decorators/component-decorators/as-sisense-component';
import type { ChartProps } from '../../../../props';
import './chart.css';
import { shouldSkipSisenseContextWaiting } from './helpers/should-skip-sisense-context-waiting';

/**
 * Renders the body the registry holds for the chart type, the way every widget family host renders
 * its body: the definition of the key, accepted only when the key names a chart, read as a
 * component of this family's props.
 *
 * A chart type the registry holds no chart definition for — one that names no built-in chart, one
 * of another family (`pivot`), or a chart type a narrowed registry omits — throws
 * `errors.unexpectedChartType`, so it reaches `onError` and the `sdkError` event under the name
 * `Chart`, as it did before `Chart` resolved its body in the registry. That is the named exception
 * to the rule the widget hosts follow: a host's contract is to render what it can, so it shows the
 * unsupported widget box for a key it cannot resolve; a typed public component's contract is that
 * a wrong `chartType` is a caller error, so it throws. The message, "Unexpected chart type", means
 * the chart type cannot be resolved in this registry, not that it is invalid: under a registry
 * narrowed to omit it, a valid chart type such as `line` throws it too. Props are forwarded as they
 * come: the body of the chart type owns them, and the facade checks nothing beyond the family.
 *
 * It is a separate component from `Chart` so that the lookup runs under the default registry mount
 * `Chart` renders around it.
 *
 * @param props - The chart props, as the public component takes them.
 * @returns The body of the chart type.
 * @throws TranslatableError `errors.unexpectedChartType` for a chart type the registry holds no
 *   chart definition for.
 */
const ChartFromRegistry = (props: ChartProps) => {
  const { chartType } = props;
  const definition = useBuiltInWidgetDefinition(chartType);
  const chartBody =
    definition && isBuiltInChartKey(chartType)
      ? widgetBodyAs<ChartProps>(definition.visualization.Component)
      : undefined;
  if (!chartBody) {
    throw new TranslatableError('errors.unexpectedChartType', { chartType });
  }
  // `createElement`, not JSX: the body is a value the registry holds, not a component this render
  // declares, and `widgetBodyAs` gives back the very same component the definition holds.
  return createElement(chartBody, props);
};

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
})((props: ChartProps) => (
  // The default mount gives a chart on explicit data, rendered with no `SisenseContextProvider`,
  // the registry it would have had under one; under a provider it does nothing.
  <DefaultWidgetRegistryMount>
    <ChartFromRegistry {...props} />
  </DefaultWidgetRegistryMount>
));
