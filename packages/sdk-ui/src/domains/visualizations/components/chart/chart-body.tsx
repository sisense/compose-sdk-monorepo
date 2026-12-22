import type { FunctionComponent } from 'react';

import type { VisualizationLikeProps } from '@/domains/widgets/widget-definitions/types';
import type { BuiltInWidget } from '@/domains/widgets/widget-metadata/built-in-widget';
import { loadingSkeletonOf } from '@/domains/widgets/widget-metadata/loading-skeleton';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';
import type {
  AreaChartProps,
  AreamapChartProps,
  AreaRangeChartProps,
  BarChartProps,
  BoxplotChartProps,
  CalendarHeatmapChartProps,
  ColumnChartProps,
  FunnelChartProps,
  IndicatorChartProps,
  KpiChartProps,
  LineChartProps,
  PieChartProps,
  PolarChartProps,
  RegularChartProps,
  SankeyChartProps,
  ScatterChartProps,
  ScattermapChartProps,
  StreamgraphChartProps,
  SunburstChartProps,
  TreemapChartProps,
} from '@/props';
import type { ChartType } from '@/types';

import './chart.css';
import { AdvancedChart } from './components/advanced-chart';
import { RegularChart } from './components/regular-chart';
import { isAdvancedChart } from './helpers/is-advanced-chart';
import { shouldSkipSisenseContextWaiting } from './helpers/should-skip-sisense-context-waiting';
import type { ChartBuilder, SupportedChartType } from './restructured-charts/types';

/**
 * A chart type whose body is the shared chart body: every chart type but `table`, whose body is
 * `Table` and which never renders a chart.
 */
export type SharedBodyChartType = Exclude<ChartType, 'table'>;

/**
 * The props interface of each chart type that renders the shared chart body: the one the typed
 * public chart of that type declares, which is also what its widget definition is checked against.
 * A type test pins the key set to {@link SharedBodyChartType}, so a new chart type must be listed
 * here, and pins each entry against that type's public props, so a key wired to another type's
 * props fails to compile — except where two chart types declare the same props type, as `bar` and
 * `column` do, which no type-level check can tell apart.
 */
export type ChartPropsByChartType = {
  line: LineChartProps;
  area: AreaChartProps;
  bar: BarChartProps;
  column: ColumnChartProps;
  polar: PolarChartProps;
  streamgraph: StreamgraphChartProps;
  pie: PieChartProps;
  funnel: FunnelChartProps;
  treemap: TreemapChartProps;
  sunburst: SunburstChartProps;
  sankey: SankeyChartProps;
  scatter: ScatterChartProps;
  indicator: IndicatorChartProps;
  kpi: KpiChartProps;
  boxplot: BoxplotChartProps;
  scattermap: ScattermapChartProps;
  areamap: AreamapChartProps;
  'calendar-heatmap': CalendarHeatmapChartProps;
  arearange: AreaRangeChartProps;
};

/**
 * The props of the body of one chart type.
 *
 * @typeParam CT - The chart type.
 */
export type ChartPropsOf<CT extends SharedBodyChartType> = ChartPropsByChartType[CT];

/**
 * A chart type the restructured chart architecture builds: the fourteen whose body is built with a
 * builder, which the body closes over and draws with that builder's renderer.
 */
type BuiltChartType = Extract<SharedBodyChartType, SupportedChartType>;

/**
 * A chart type the restructured chart architecture does not build: the five the shared body draws
 * with `SisenseChart`, `Scattermap` or `IndicatorCanvas`, whose body is built with no builder.
 */
type LegacyBodyChartType = Exclude<SharedBodyChartType, SupportedChartType>;

/**
 * What the shared chart body takes from the manifest of its chart type: the chart type it renders,
 * as the literal its manifest declares, and the skeleton it shows while the Sisense context loads.
 *
 * @typeParam CT - The chart type the manifest declares.
 */
type ChartManifest<CT extends SharedBodyChartType> = Pick<BuiltInWidget, 'loadingSkeleton'> & {
  readonly chartType: CT;
};

/**
 * The name every chart renders under. It names the error boundary and the error-tracking events of
 * both render paths — the public `Chart` and the body of a chart widget definition — so a chart
 * failure reaches `onError` and `sdkError` under the same `componentName` whichever path drew it.
 * Changing it is an observable change for every host that reads that name.
 *
 * Init tracking is not named here on both paths: `withTracking` suppresses the `sdkComponentInit`
 * event of everything below a tracked component, so a chart under a widget host fires none and
 * only a public `Chart` fires one under this name.
 */
const CHART_COMPONENT_NAME = 'Chart';

/**
 * Builds the chrome-less body of one chart type: the component a chart widget definition hands to
 * its host, which renders the chart itself with no widget chrome around it.
 *
 * The manifest alone says which chart type this is: the body fixes that chart type, overriding a
 * `chartType` prop the caller passes, takes its loading skeleton from the manifest, and takes its
 * props type from the manifest's chart type through {@link ChartPropsOf}. A definition therefore
 * names its manifest once — `asChartBody(pie, pieChartBuilder)` under
 * `satisfies WidgetDefinition<PieChartProps>` —
 * and a body built from another chart type's manifest does not compile, unless the two types
 * declare the same props type (`bar` and `column`), which the compiler cannot tell apart.
 *
 * The body keeps the advanced/regular branch of the public `Chart`: the branch is decided by the
 * data options, so a cartesian chart whose measures carry `forecast` or `trend` renders through
 * `AdvancedChart`, and every other chart through `RegularChart`. The tabular body is not built
 * here: `table` renders `Table`, not a chart.
 *
 * The builder of the chart type comes with the manifest, as the second argument, and is the only
 * way the render path reaches one: the body hands it to `RegularChart`, which hands it on to the
 * chart helpers, so no helper resolves a builder by chart type. The two overloads key the builder
 * to the manifest's chart type: a {@link BuiltChartType} must be given its own builder, and a
 * {@link LegacyBodyChartType} must be given none.
 *
 * @param manifest - The manifest of the chart type, read for its chart type and skeleton.
 * @param builder - The builder of the chart type, for a chart type that has one.
 * @typeParam CT - The chart type of the manifest, inferred from it.
 * @returns The body component of that chart type.
 */
export function asChartBody<CT extends BuiltChartType>(
  manifest: ChartManifest<CT>,
  // `NoInfer`: the chart type is the manifest's, so a builder of another chart type is rejected
  // rather than widening the chart type to the union of the two.
  builder: NoInfer<ChartBuilder<CT>>,
): FunctionComponent<ChartPropsOf<CT>>;
export function asChartBody<CT extends LegacyBodyChartType>(
  manifest: ChartManifest<CT>,
): FunctionComponent<ChartPropsOf<CT>>;
/**
 * Implementation of the two overloads above, which carry the contract.
 *
 * @param manifest - The manifest of the chart type.
 * @param builder - The builder of the chart type, when it has one.
 * @typeParam CT - The chart type of the manifest.
 * @returns The body component of that chart type.
 */
export function asChartBody<CT extends SharedBodyChartType>(
  manifest: ChartManifest<CT>,
  builder?: ChartBuilder,
): FunctionComponent<ChartPropsOf<CT>> {
  return asSisenseComponent({
    componentName: CHART_COMPONENT_NAME,
    loadingSkeleton: loadingSkeletonOf(manifest),
    shouldSkipSisenseContextWaiting,
    customContextErrorMessageKey: 'errors.chartNoSisenseContext',
  })((props: ChartPropsOf<CT>) => {
    // The props of one chart type (`LineChartProps`, …) are the chart props of that type once its
    // chart type is added; the body is the only place that knows which type that is.
    const chartProps = {
      ...(props as VisualizationLikeProps),
      chartType: manifest.chartType,
    } as unknown as RegularChartProps;
    // The advanced path only adds the trend and forecast measures around the regular one, so the
    // branch picks which component draws the same props.
    const Body = isAdvancedChart(chartProps) ? AdvancedChart : RegularChart;
    return <Body {...chartProps} chartBuilder={builder} />;
  });
}
